using Antree.Api.Domain;
using FluentValidation;
using MediatR;

namespace Antree.Api.Application;

public sealed record ServiceView(Guid Id, string Name, string Prefix);
public sealed record BranchView(string Name, IReadOnlyList<ServiceView> Services);
public sealed record TicketView(Guid Id, Guid ServiceId, string Number, TicketStatus Status, string? CounterName);
public sealed record DisplayCall(string Number, string CounterName);
public sealed record DisplayView(IReadOnlyList<DisplayCall> CurrentCalls);
public sealed record CounterView(
    string Name, ServiceView Service, TicketView? CurrentTicket, int WaitingCount);
public sealed record MutationResult(TicketView? Ticket, bool Changed, bool Busy = false);

public sealed record GetBranch(QueueScope Scope) : IRequest<BranchView?>;
public sealed record GetTicket(QueueScope Scope, Guid TicketId) : IRequest<TicketView?>;
public sealed record GetDisplay(QueueScope Scope) : IRequest<DisplayView?>;
public sealed record GetCounter(QueueScope Scope, Guid CounterId) : IRequest<CounterView?>;
public sealed record RegisterTicket(QueueScope Scope, Guid ServiceId, Guid RequestId) : IRequest<MutationResult>;
public sealed record CallNext(QueueScope Scope, Guid CounterId, Guid RequestId) : IRequest<MutationResult?>;
public sealed record CompleteTicket(QueueScope Scope, Guid CounterId, Guid TicketId) : IRequest<MutationResult>;

public sealed class RegisterTicketValidator : AbstractValidator<RegisterTicket>
{
    public RegisterTicketValidator()
    {
        RuleFor(x => x.ServiceId).NotEmpty();
        RuleFor(x => x.RequestId).NotEmpty();
    }
}

public sealed class CallNextValidator : AbstractValidator<CallNext>
{
    public CallNextValidator() => RuleFor(x => x.RequestId).NotEmpty();
}

public interface IQueueStore
{
    Task<BranchView?> GetBranch(GetBranch query, CancellationToken cancellationToken);
    Task<TicketView?> GetTicket(GetTicket query, CancellationToken cancellationToken);
    Task<DisplayView?> GetDisplay(GetDisplay query, CancellationToken cancellationToken);
    Task<CounterView?> GetCounter(GetCounter query, CancellationToken cancellationToken);
    Task<MutationResult> Register(RegisterTicket command, CancellationToken cancellationToken);
    Task<MutationResult?> Call(CallNext command, CancellationToken cancellationToken);
    Task<MutationResult> Complete(CompleteTicket command, CancellationToken cancellationToken);
}

public interface IQueueNotifications
{
    Task Publish(QueueScope scope, Guid ticketId);
}

public sealed class QueueHandlers(IQueueStore store, IQueueNotifications notifications) :
    IRequestHandler<GetBranch, BranchView?>, IRequestHandler<GetTicket, TicketView?>,
    IRequestHandler<GetDisplay, DisplayView?>, IRequestHandler<GetCounter, CounterView?>,
    IRequestHandler<RegisterTicket, MutationResult>, IRequestHandler<CallNext, MutationResult?>,
    IRequestHandler<CompleteTicket, MutationResult>
{
    public Task<BranchView?> Handle(GetBranch query, CancellationToken ct) => store.GetBranch(query, ct);
    public Task<TicketView?> Handle(GetTicket query, CancellationToken ct) => store.GetTicket(query, ct);
    public Task<DisplayView?> Handle(GetDisplay query, CancellationToken ct) => store.GetDisplay(query, ct);
    public Task<CounterView?> Handle(GetCounter query, CancellationToken ct) => store.GetCounter(query, ct);

    public async Task<MutationResult> Handle(RegisterTicket command, CancellationToken ct)
    {
        var result = await store.Register(command, ct);
        await Publish(command.Scope, result);
        return result;
    }

    public async Task<MutationResult?> Handle(CallNext command, CancellationToken ct)
    {
        var result = await store.Call(command, ct);
        await Publish(command.Scope, result);
        return result;
    }

    public async Task<MutationResult> Handle(CompleteTicket command, CancellationToken ct)
    {
        var result = await store.Complete(command, ct);
        await Publish(command.Scope, result);
        return result;
    }

    private Task Publish(QueueScope scope, MutationResult? result) =>
        result is { Changed: true, Ticket: { } ticket }
            ? notifications.Publish(scope, ticket.Id)
            : Task.CompletedTask;
}
