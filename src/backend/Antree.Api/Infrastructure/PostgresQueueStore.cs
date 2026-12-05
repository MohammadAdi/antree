using Antree.Api.Application;
using Antree.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace Antree.Api.Infrastructure;

public sealed class PostgresQueueStore(QueueDb db, TimeProvider clock) : IQueueStore
{
    public async Task<BranchView?> GetBranch(GetBranch query, CancellationToken ct)
    {
        var name = await db.Branches.Where(x => x.TenantId == query.Scope.TenantId && x.Id == query.Scope.BranchId)
            .Select(x => x.Name).SingleOrDefaultAsync(ct);
        if (name is null) return null;

        var services = await Services(query.Scope).OrderBy(x => x.Prefix)
            .Select(x => new ServiceView(x.Id, x.Name, x.Prefix)).ToListAsync(ct);
        return new BranchView(name, services);
    }

    public async Task<TicketView?> GetTicket(GetTicket query, CancellationToken ct)
    {
        var ticket = await Tickets(query.Scope).AsNoTracking().SingleOrDefaultAsync(x => x.Id == query.TicketId, ct);
        return ticket is null ? null : ToView(ticket);
    }

    public async Task<DisplayView?> GetDisplay(GetDisplay query, CancellationToken ct)
    {
        if (!await db.Branches.AnyAsync(x => x.TenantId == query.Scope.TenantId &&
            x.Id == query.Scope.BranchId, ct)) return null;

        var calls = await Tickets(query.Scope).Where(x => x.Status == TicketStatus.Called)
            .OrderByDescending(x => x.CalledAt).ThenBy(x => x.Id)
            .Select(x => new DisplayCall(x.Number, x.CounterName!)).ToListAsync(ct);
        return new DisplayView(calls);
    }

    public async Task<CounterView?> GetCounter(GetCounter query, CancellationToken ct)
    {
        var counter = await db.Counters.AsNoTracking().SingleOrDefaultAsync(x => x.TenantId == query.Scope.TenantId &&
            x.BranchId == query.Scope.BranchId && x.Id == query.CounterId, ct);
        if (counter is null) return null;

        var service = await Services(query.Scope).Where(x => x.Id == counter.ServiceId)
            .Select(x => new ServiceView(x.Id, x.Name, x.Prefix)).SingleAsync(ct);
        var tickets = Tickets(query.Scope);
        var current = await tickets.AsNoTracking()
            .SingleOrDefaultAsync(x => x.CounterId == counter.Id && x.Status == TicketStatus.Called, ct);
        var waitingCount = await tickets.CountAsync(x => x.ServiceId == counter.ServiceId &&
            x.Status == TicketStatus.Waiting, ct);
        return new CounterView(counter.Name, service, current is null ? null : ToView(current), waitingCount);
    }

    public async Task<MutationResult> Register(RegisterTicket command, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var service = await LockService(command.Scope, command.ServiceId, ct);
        if (service is null) return new MutationResult(null, false);

        var existing = await Tickets(command.Scope).SingleOrDefaultAsync(x =>
            x.ServiceId == service.Id && x.RegistrationRequestId == command.RequestId, ct);
        if (existing is not null) return new MutationResult(ToView(existing), false);

        var ticket = service.Issue(command.RequestId, clock.GetUtcNow());
        db.Tickets.Add(ticket);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return new MutationResult(ToView(ticket), true);
    }

    public async Task<MutationResult?> Call(CallNext command, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var counter = await LockCounter(command.Scope, command.CounterId, ct);
        if (counter is null) return null;

        var tickets = Tickets(command.Scope);
        var existing = await tickets.SingleOrDefaultAsync(x => x.CounterId == counter.Id &&
            x.DispatchRequestId == command.RequestId, ct);
        if (existing is not null) return new MutationResult(ToView(existing), false);

        if (await tickets.AnyAsync(x => x.CounterId == counter.Id && x.Status == TicketStatus.Called, ct))
        {
            return new MutationResult(null, false, Busy: true);
        }

        // Number issuance and dispatch use the same service lock. Each counter holds its
        // own lock first, then takes the service lock, preserving FIFO across counters.
        await LockService(command.Scope, counter.ServiceId, ct);
        var ticket = await tickets.Where(x => x.ServiceId == counter.ServiceId && x.Status == TicketStatus.Waiting)
            .OrderBy(x => x.Sequence).FirstOrDefaultAsync(ct);
        if (ticket is null) return new MutationResult(null, false);

        ticket.Call(counter, command.RequestId, clock.GetUtcNow());
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return new MutationResult(ToView(ticket), true);
    }

    public async Task<MutationResult> Complete(CompleteTicket command, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var counter = await LockCounter(command.Scope, command.CounterId, ct);
        if (counter is null) return new MutationResult(null, false);

        var ticket = await Tickets(command.Scope).SingleOrDefaultAsync(x => x.Id == command.TicketId &&
            x.CounterId == counter.Id, ct);
        if (ticket is null) return new MutationResult(null, false);
        if (ticket.Status == TicketStatus.Completed) return new MutationResult(ToView(ticket), false);

        ticket.Complete(counter.Id);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return new MutationResult(ToView(ticket), true);
    }

    private IQueryable<ServiceQueue> Services(QueueScope scope) =>
        db.ServiceQueues.Where(x => x.TenantId == scope.TenantId && x.BranchId == scope.BranchId);

    private IQueryable<Ticket> Tickets(QueueScope scope) =>
        db.Tickets.Where(x => x.TenantId == scope.TenantId && x.BranchId == scope.BranchId);

    private async Task<ServiceQueue?> LockService(QueueScope scope, Guid id, CancellationToken ct) =>
        (await db.ServiceQueues.FromSqlInterpolated($"""
            SELECT * FROM service_queues
            WHERE tenant_id = {scope.TenantId} AND branch_id = {scope.BranchId} AND id = {id}
            FOR UPDATE
            """).ToListAsync(ct)).SingleOrDefault();

    private async Task<Counter?> LockCounter(QueueScope scope, Guid id, CancellationToken ct) =>
        (await db.Counters.FromSqlInterpolated($"""
            SELECT * FROM counters
            WHERE tenant_id = {scope.TenantId} AND branch_id = {scope.BranchId} AND id = {id}
            FOR UPDATE
            """).ToListAsync(ct)).SingleOrDefault();

    private static TicketView ToView(Ticket ticket) =>
        new(ticket.Id, ticket.ServiceId, ticket.Number, ticket.Status, ticket.CounterName);
}
