namespace Antree.Infrastructure;

internal abstract class ScopedRepository(QueueDb db)
{
    protected QueueDb Db { get; } = db;

    protected IQueryable<Branch> Branches(QueueScope scope) =>
        Db.Branches.Where(branch => branch.TenantId == scope.TenantId && branch.Id == scope.BranchId);

    protected IQueryable<TEntity> InScope<TEntity>(QueueScope scope) where TEntity : class, IBranchScopedEntity =>
        Db.Set<TEntity>().Where(entity => entity.TenantId == scope.TenantId && entity.BranchId == scope.BranchId);

    protected static TicketView ToView(Ticket ticket) =>
        new(ticket.Id, ticket.ServiceId, ticket.Number, ticket.Status, ticket.CounterName, ticket.CreatedAt, ticket.CompletedAt);
}
