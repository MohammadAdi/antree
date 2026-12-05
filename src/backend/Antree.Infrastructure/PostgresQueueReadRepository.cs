namespace Antree.Infrastructure;

internal sealed class PostgresQueueReadRepository(QueueDb db) : ScopedRepository(db), IQueueReadRepository
{
    public async Task<BranchView?> GetBranch(GetBranch query, CancellationToken ct)
    {
        var name = await Branches(query.Scope)
            .Select(x => x.Name).SingleOrDefaultAsync(ct);
        if (name is null) return null;

        var services = await InScope<ServiceQueue>(query.Scope).OrderBy(x => x.Prefix)
            .Select(x => new ServiceView(x.Id, x.Name, x.Prefix)).ToListAsync(ct);
        return new BranchView(name, services);
    }

    public async Task<TicketView?> GetTicket(GetTicket query, CancellationToken ct)
    {
        var ticket = await InScope<Ticket>(query.Scope).AsNoTracking().SingleOrDefaultAsync(x => x.Id == query.TicketId, ct);
        return ticket is null ? null : ToView(ticket);
    }

    public async Task<DisplayView?> GetDisplay(GetDisplay query, CancellationToken ct)
    {
        if (!await Branches(query.Scope).AnyAsync(ct)) return null;

        var calls = await InScope<Ticket>(query.Scope).Where(x => x.Status == TicketStatus.Called)
            .OrderByDescending(x => x.CalledAt).ThenBy(x => x.Id)
            .Select(x => new DisplayCall(x.Number, x.CounterName!)).ToListAsync(ct);
        return new DisplayView(calls);
    }

    public async Task<CounterView?> GetCounter(GetCounter query, CancellationToken ct)
    {
        var counter = await InScope<Counter>(query.Scope).AsNoTracking().SingleOrDefaultAsync(x => x.Id == query.CounterId, ct);
        if (counter is null) return null;

        var service = await InScope<ServiceQueue>(query.Scope).Where(x => x.Id == counter.ServiceId)
            .Select(x => new ServiceView(x.Id, x.Name, x.Prefix)).SingleAsync(ct);
        var tickets = InScope<Ticket>(query.Scope);
        var current = await tickets.AsNoTracking()
            .SingleOrDefaultAsync(x => x.CounterId == counter.Id && x.Status == TicketStatus.Called, ct);
        var waitingCount = await tickets.CountAsync(x => x.ServiceId == counter.ServiceId &&
            x.Status == TicketStatus.Waiting, ct);
        return new CounterView(counter.Name, service, current is null ? null : ToView(current), waitingCount);
    }
}
