using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;

namespace Antree.Api.Web;

internal static class StaffAuthentication
{
    public const string Scheme = "Staff";
    private const string SessionClaim = "staff_session_id";
    private const string TenantClaim = "tenant_id";
    private const string BranchClaim = "branch_id";
    private const string CounterClaim = "counter_id";
    private const string BranchNameClaim = "branch_name";

    public static ClaimsPrincipal Principal(Guid sessionId, StaffContext staff) =>
        new(new ClaimsIdentity([
            new Claim(SessionClaim, sessionId.ToString()),
            new Claim(ClaimTypes.NameIdentifier, staff.Id.ToString()),
            new Claim(ClaimTypes.Role, staff.Role.ToString()),
            new Claim(TenantClaim, staff.TenantId.ToString()),
            new Claim(BranchClaim, staff.BranchId?.ToString() ?? ""),
            new Claim(BranchNameClaim, staff.BranchName ?? ""),
            new Claim(CounterClaim, staff.CounterId?.ToString() ?? ""),
        ], Scheme));

    public static Guid? SessionId(ClaimsPrincipal? principal) =>
        Guid.TryParse(principal?.FindFirst(SessionClaim)?.Value, out var id) ? id : null;

    public static StaffContext Scope(ClaimsPrincipal principal) =>
        new(Guid.Parse(principal.FindFirst(ClaimTypes.NameIdentifier)!.Value),
            Enum.Parse<StaffRole>(principal.FindFirst(ClaimTypes.Role)!.Value),
            Guid.Parse(principal.FindFirst(TenantClaim)!.Value),
            Guid.TryParse(principal.FindFirst(BranchClaim)?.Value, out var branchId) ? branchId : null,
            branchId == Guid.Empty ? null : principal.FindFirst(BranchNameClaim)?.Value,
            Guid.TryParse(principal.FindFirst(CounterClaim)?.Value, out var counterId) ? counterId : null);
}

internal sealed class StaffCookieEvents(IStaffRepository repository, TimeProvider clock) : CookieAuthenticationEvents
{
    public override async Task ValidatePrincipal(CookieValidatePrincipalContext context)
    {
        var id = StaffAuthentication.SessionId(context.Principal);
        var staff = id is Guid sessionId
            ? await repository.FindSession(sessionId, clock.GetUtcNow(), context.HttpContext.RequestAborted)
            : null;
        if (staff is null)
        {
            context.RejectPrincipal();
            return;
        }

        context.ReplacePrincipal(StaffAuthentication.Principal(id!.Value, staff));
    }

    public override Task RedirectToLogin(Microsoft.AspNetCore.Authentication.RedirectContext<CookieAuthenticationOptions> context)
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    }

    public override Task RedirectToAccessDenied(Microsoft.AspNetCore.Authentication.RedirectContext<CookieAuthenticationOptions> context)
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    }
}

internal sealed class StaffPasswordHasher : IStaffPasswordHasher
{
    private readonly PasswordHasher<string> hasher = new();
    private readonly string fallbackHash;

    public StaffPasswordHasher() =>
        fallbackHash = hasher.HashPassword("", Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));

    public string Hash(string password) => hasher.HashPassword("", password);

    public bool Verify(string? hash, string password)
    {
        var result = hasher.VerifyHashedPassword("", hash ?? fallbackHash, password);
        return hash is not null && result != PasswordVerificationResult.Failed;
    }
}
