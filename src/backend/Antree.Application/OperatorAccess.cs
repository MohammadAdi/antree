using System.Security.Cryptography;
using System.Text;

namespace Antree.Application;

public sealed record OperatorView(Guid Id, string Email, Guid? CounterId, string? CounterName, string State);

public sealed record InviteOperator(QueueScope Scope, Guid CounterId, string Email) : IRequest<OperatorInvitation>;
public sealed record ListOperators(QueueScope Scope) : IRequest<IReadOnlyList<OperatorView>>;
public sealed record RevokeOperator(QueueScope Scope, Guid Id) : IRequest<bool>;
public sealed record ActivateOperator(string Token, string Password) : IRequest<bool>
{
    public override string ToString() => nameof(ActivateOperator);
}

public enum InviteOutcome { Invited, Assigned, CounterNotFound, AccountUnavailable }

public sealed record OperatorInvitation(
    InviteOutcome Outcome, OperatorView? Operator, string? ActivationToken = null, DateTimeOffset? ExpiresAt = null)
{
    public override string ToString() => Outcome.ToString();
}

public interface IOperatorAccessRepository
{
    Task<IReadOnlyList<OperatorView>> List(QueueScope scope, DateTimeOffset now, CancellationToken ct);
    Task<OperatorInvitation> Invite(QueueScope scope, Guid counterId, string email, string digest, DateTimeOffset expiresAt, CancellationToken ct);
    Task<bool> Activate(string digest, string passwordHash, DateTimeOffset now, CancellationToken ct);
    Task<bool> Revoke(QueueScope scope, Guid id, CancellationToken ct);
}

public sealed class InviteOperatorValidator : AbstractValidator<InviteOperator>
{
    public InviteOperatorValidator()
    {
        RuleFor(x => x.CounterId).NotEmpty();
        RuleFor(x => x.Email).NotEmpty().MaximumLength(254).EmailAddress();
    }
}

public sealed class ActivateOperatorValidator : AbstractValidator<ActivateOperator>
{
    public ActivateOperatorValidator()
    {
        RuleFor(x => x.Token).NotEmpty().Matches("^[0-9A-Fa-f]{64}$");
        RuleFor(x => x.Password).NotEmpty().Length(12, 1024);
    }
}

internal sealed class OperatorAccessHandlers(IOperatorAccessRepository repository, IStaffPasswordHasher hasher, TimeProvider clock)
    : IRequestHandler<InviteOperator, OperatorInvitation>, IRequestHandler<ActivateOperator, bool>,
      IRequestHandler<RevokeOperator, bool>, IRequestHandler<ListOperators, IReadOnlyList<OperatorView>>
{
    public Task<IReadOnlyList<OperatorView>> Handle(ListOperators command, CancellationToken ct) =>
        repository.List(command.Scope, clock.GetUtcNow(), ct);

    public async Task<OperatorInvitation> Handle(InviteOperator command, CancellationToken ct)
    {
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var expiresAt = clock.GetUtcNow().AddHours(24);
        var result = await repository.Invite(command.Scope, command.CounterId, command.Email.Trim().ToUpperInvariant(),
            Digest(token), expiresAt, ct);
        return result.Outcome == InviteOutcome.Invited
            ? result with { ActivationToken = token, ExpiresAt = expiresAt }
            : result;
    }

    public Task<bool> Handle(ActivateOperator command, CancellationToken ct) =>
        repository.Activate(Digest(command.Token), hasher.Hash(command.Password), clock.GetUtcNow(), ct);

    public Task<bool> Handle(RevokeOperator command, CancellationToken ct) => repository.Revoke(command.Scope, command.Id, ct);

    private static string Digest(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.ASCII.GetBytes(token.ToUpperInvariant())));
}
