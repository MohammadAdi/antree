using System.Text.Json.Serialization;

namespace Antree.Application;

public sealed record StaffContext(Guid Id, StaffRole Role, Guid TenantId, Guid? BranchId, string? BranchName,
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
public sealed record ProvisionOwner(Guid TenantId, string CompanyName, string Email, string Password) : IRequest<ProvisionResult>
{
    public override string ToString() => nameof(ProvisionOwner);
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
    Task<bool> CompanyExists(Guid tenant, CancellationToken ct);
    Task<bool> CreateOwner(StaffAccount account, string companyName, CancellationToken ct);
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
      IRequestHandler<ProvisionBranchAdmin, ProvisionResult>, IRequestHandler<ProvisionOwner, ProvisionResult>
{
    public async Task<StaffSignIn?> Handle(SignInStaff request, CancellationToken ct)
    {
        var account = await repository.FindAccount(Normalize(request.Email), ct);
        var activeAccount = account is { IsActive: true } ? account : null;
        if (!passwords.Verify(activeAccount?.PasswordHash, request.Password) || activeAccount is null) return null;
        account = activeAccount;

        string? branchName = null;
        if (account.Role == StaffRole.Owner)
        {
            if (!await repository.CompanyExists(account.TenantId, ct)) return null;
        }
        else
        {
            if (account.BranchId is not Guid branchId) return null;
            branchName = await repository.FindBranchName(new QueueScope(account.TenantId, branchId), ct);
            if (branchName is null) return null;
        }

        var now = clock.GetUtcNow();
        var session = new StaffSession { AccountId = account.Id, ExpiresAt = now.AddHours(8), SecurityVersion = account.SecurityVersion };
        await repository.CreateSession(session, now, ct);
        return new StaffSignIn(session.Id, session.ExpiresAt,
            new StaffContext(account.Id, account.Role, account.TenantId, account.BranchId, branchName, account.CounterId));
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

    public async Task<ProvisionResult> Handle(ProvisionOwner request, CancellationToken ct)
    {
        var companyName = request.CompanyName.Trim();
        var validation = await new SignInStaffValidator().ValidateAsync(new SignInStaff(request.Email, request.Password), ct);
        if (!validation.IsValid || request.Password.Length < 12 || request.TenantId == Guid.Empty ||
            companyName.Length is 0 or > 100) return ProvisionResult.InvalidInput;

        var account = new StaffAccount
        {
            TenantId = request.TenantId, Role = StaffRole.Owner, NormalizedEmail = Normalize(request.Email),
            PasswordHash = passwords.Hash(request.Password),
        };
        return await repository.CreateOwner(account, companyName, ct) ? ProvisionResult.Created : ProvisionResult.AccountExists;
    }

    private static string Normalize(string email) => email.Trim().ToUpperInvariant();
}
