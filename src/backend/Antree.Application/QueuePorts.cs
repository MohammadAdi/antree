namespace Antree.Application;

public interface IQueueReadRepository
{
    Task<BranchView?> GetBranch(GetBranch query, CancellationToken cancellationToken);
    Task<TicketView?> GetTicket(GetTicket query, CancellationToken cancellationToken);
    Task<DisplayView?> GetDisplay(GetDisplay query, CancellationToken cancellationToken);
    Task<CounterView?> GetCounter(GetCounter query, CancellationToken cancellationToken);
}

public interface IQueueWriteRepository
{
    Task<MutationResult> Register(RegisterTicket command, CancellationToken cancellationToken);
    Task<MutationResult?> Call(CallNext command, CancellationToken cancellationToken);
    Task<MutationResult> Complete(CompleteTicket command, CancellationToken cancellationToken);
}

public interface IQueueNotifications
{
    Task Publish(QueueScope scope, Guid ticketId);
}
