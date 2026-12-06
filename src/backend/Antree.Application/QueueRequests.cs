using FluentValidation;

namespace Antree.Application;

public sealed record ServiceView(Guid Id, string Name, string Prefix);
public sealed record BranchView(string Name, IReadOnlyList<ServiceView> Services);
public sealed record TicketView(Guid Id, Guid ServiceId, string Number, TicketStatus Status, string? CounterName,
    DateTimeOffset CreatedAt, DateTimeOffset? CompletedAt);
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
