namespace Antree.Application;

internal sealed class QueueQueryHandlers(IQueueReadRepository repository) :
    IRequestHandler<GetBranch, BranchView?>, IRequestHandler<GetTicket, TicketView?>,
    IRequestHandler<GetDisplay, DisplayView?>, IRequestHandler<GetCounter, CounterView?>
{
    public Task<BranchView?> Handle(GetBranch query, CancellationToken ct) => repository.GetBranch(query, ct);
    public Task<TicketView?> Handle(GetTicket query, CancellationToken ct) => repository.GetTicket(query, ct);
    public Task<DisplayView?> Handle(GetDisplay query, CancellationToken ct) => repository.GetDisplay(query, ct);
    public Task<CounterView?> Handle(GetCounter query, CancellationToken ct) => repository.GetCounter(query, ct);
}

internal sealed class QueueCommandHandlers(QueueCommandService service) :
    IRequestHandler<RegisterTicket, MutationResult>, IRequestHandler<CallNext, MutationResult?>,
    IRequestHandler<CompleteTicket, MutationResult>
{
    public Task<MutationResult> Handle(RegisterTicket command, CancellationToken ct) => service.Register(command, ct);
    public Task<MutationResult?> Handle(CallNext command, CancellationToken ct) => service.Call(command, ct);
    public Task<MutationResult> Handle(CompleteTicket command, CancellationToken ct) => service.Complete(command, ct);
}
