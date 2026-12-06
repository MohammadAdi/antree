namespace Antree.Infrastructure;

internal sealed class PostgresQueueWriteRepository(QueueDb db, TimeProvider clock) :
    ScopedRepository(db), IQueueWriteRepository
{
    public async Task<MutationResult> Register(RegisterTicket command, CancellationToken ct)
    {
        await using var tx = await Db.Database.BeginTransactionAsync(ct);
        var service = await LockService(command.Scope, command.ServiceId, ct);
        if (service is null) return new MutationResult(null, false);

        var existing = await InScope<Ticket>(command.Scope).SingleOrDefaultAsync(x =>
            x.ServiceId == service.Id && x.RegistrationRequestId == command.RequestId, ct);
        if (existing is not null) return new MutationResult(ToView(existing), false);

        var ticket = service.Issue(command.RequestId, clock.GetUtcNow());
        Db.Tickets.Add(ticket);
        await Db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return new MutationResult(ToView(ticket), true);
    }

    public async Task<MutationResult?> Call(CallNext command, CancellationToken ct)
    {
        await using var tx = await Db.Database.BeginTransactionAsync(ct);
        var counter = await LockCounter(command.Scope, command.CounterId, ct);
        if (counter is null) return null;

        var tickets = InScope<Ticket>(command.Scope);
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
        await Db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return new MutationResult(ToView(ticket), true);
    }

    public async Task<MutationResult> Complete(CompleteTicket command, CancellationToken ct)
    {
        await using var tx = await Db.Database.BeginTransactionAsync(ct);
        var counter = await LockCounter(command.Scope, command.CounterId, ct);
        if (counter is null) return new MutationResult(null, false);

        var ticket = await InScope<Ticket>(command.Scope).SingleOrDefaultAsync(x => x.Id == command.TicketId &&
            x.CounterId == counter.Id, ct);
        if (ticket is null) return new MutationResult(null, false);
        if (ticket.Status == TicketStatus.Completed) return new MutationResult(ToView(ticket), false);

        ticket.Complete(counter.Id, clock.GetUtcNow());
        await Db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return new MutationResult(ToView(ticket), true);
    }

    private async Task<ServiceQueue?> LockService(QueueScope scope, Guid id, CancellationToken ct) =>
        (await Db.ServiceQueues.FromSqlInterpolated($"""
            SELECT * FROM service_queues
            WHERE tenant_id = {scope.TenantId} AND branch_id = {scope.BranchId} AND id = {id}
            FOR UPDATE
            """).ToListAsync(ct)).SingleOrDefault();

    private async Task<Counter?> LockCounter(QueueScope scope, Guid id, CancellationToken ct) =>
        (await Db.Counters.FromSqlInterpolated($"""
            SELECT * FROM counters
            WHERE tenant_id = {scope.TenantId} AND branch_id = {scope.BranchId} AND id = {id}
            FOR UPDATE
            """).ToListAsync(ct)).SingleOrDefault();
}
