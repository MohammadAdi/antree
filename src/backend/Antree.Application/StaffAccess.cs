using System.Text.Json.Serialization;

namespace Antree.Application;

public sealed record StaffContext(Guid Id, StaffRole Role, Guid TenantId, Guid BranchId, string BranchName,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? CounterId = null);
public sealed record StaffSignIn(Guid SessionId, DateTimeOffset ExpiresAt, StaffContext Staff);

public sealed record SignInStaff(string Email, string Password) : IRequest<StaffSignIn?>
{
    public override string ToString() => nameof(SignInStaff);
}
public sealed record SignOutStaff(Guid SessionId) : IRequest;
public sealed record ProvisionBranchAdmin(QueueScope Scope, string Email, string Password) : IRequest<ProvisionResult>
{
    public override string ToString() => nameof(ProvisionBranchAdmin);
}
public enum ProvisionResult { Created, InvalidInput, BranchNotFound, AccountExists }

public interface IStaffPasswordHasher
{
    string Hash(string password);
    bool Verify(string? hash, string password);
}

public interface IStaffRepository
{
    Task<StaffAccount?> FindAccount(string normalizedEmail, CancellationToken ct);
    Task<string?> FindBranchName(QueueScope scope, CancellationToken ct);
    Task<bool> CreateAccount(StaffAccount account, CancellationToken ct);
    Task CreateSession(StaffSession session, DateTimeOffset now, CancellationToken ct);
    Task<StaffContext?> FindSession(Guid sessionId, DateTimeOffset now, CancellationToken ct);
    Task DeleteSession(Guid sessionId, CancellationToken ct);
}

public sealed class SignInStaffValidator : AbstractValidator<SignInStaff>
{
    public SignInStaffValidator()
    {
        RuleFor(x => x.Email).NotEmpty().MaximumLength(254).EmailAddress();
        RuleFor(x => x.Password).NotEmpty().MaximumLength(1024);
    }
}

internal sealed class StaffHandlers(IStaffRepository repository, IStaffPasswordHasher passwords, TimeProvider clock)
    : IRequestHandler<SignInStaff, StaffSignIn?>, IRequestHandler<SignOutStaff>,
      IRequestHandler<ProvisionBranchAdmin, ProvisionResult>
{
    public async Task<StaffSignIn?> Handle(SignInStaff request, CancellationToken ct)
    {
        var account = await repository.FindAccount(Normalize(request.Email), ct);
        var activeAccount = account is { IsActive: true } ? account : null;
        if (!passwords.Verify(activeAccount?.PasswordHash, request.Password) || activeAccount is null) return null;
        account = activeAccount;

        var scope = new QueueScope(account.TenantId, account.BranchId);
        var name = await repository.FindBranchName(scope, ct);
        if (name is null) return null;

        var now = clock.GetUtcNow();
        var session = new StaffSession { AccountId = account.Id, ExpiresAt = now.AddHours(8), SecurityVersion = account.SecurityVersion };
        await repository.CreateSession(session, now, ct);
        return new StaffSignIn(session.Id, session.ExpiresAt,
            new StaffContext(account.Id, account.Role, scope.TenantId, scope.BranchId, name, account.CounterId));
    }

    public Task Handle(SignOutStaff request, CancellationToken ct) => repository.DeleteSession(request.SessionId, ct);

    public async Task<ProvisionResult> Handle(ProvisionBranchAdmin request, CancellationToken ct)
    {
        var validation = await new SignInStaffValidator().ValidateAsync(new SignInStaff(request.Email, request.Password), ct);
        if (!validation.IsValid || request.Password.Length < 12 || request.Scope.TenantId == Guid.Empty ||
            request.Scope.BranchId == Guid.Empty) return ProvisionResult.InvalidInput;

        if (await repository.FindBranchName(request.Scope, ct) is null) return ProvisionResult.BranchNotFound;

        var normalizedEmail = Normalize(request.Email);
        if (await repository.FindAccount(normalizedEmail, ct) is not null) return ProvisionResult.AccountExists;

        var account = new StaffAccount {
            TenantId = request.Scope.TenantId, BranchId = request.Scope.BranchId,
            Role = StaffRole.BranchAdmin, NormalizedEmail = normalizedEmail,
            PasswordHash = passwords.Hash(request.Password),
        };
        return await repository.CreateAccount(account, ct) ? ProvisionResult.Created : ProvisionResult.AccountExists;
    }

    private static string Normalize(string email) => email.Trim().ToUpperInvariant();
}
