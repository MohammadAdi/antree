using System.Linq;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace Antree.Api.Web;

public sealed class PilotAuthentication(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    IWebHostEnvironment environment,
    IConfiguration configuration) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "Pilot";
    public const string TenantClaim = "tenant_id";
    public const string BranchClaim = "branch_id";
    public const string CounterClaim = "counter_id";

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        const string prefix = SchemeName + " ";
        var header = Request.Headers.Authorization.ToString();
        if (!environment.IsDevelopment() || !header.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        var suppliedKey = SHA256.HashData(Encoding.UTF8.GetBytes(header[prefix.Length..]));
        var grants = configuration.GetSection("Pilot:Operators").Get<Grant[]>() ?? [];
        var matching = grants.Where(grant => grant.Key is { Length: >= 32 } &&
            CryptographicOperations.FixedTimeEquals(suppliedKey, SHA256.HashData(Encoding.UTF8.GetBytes(grant.Key))))
            .Take(2).ToArray();
        if (matching.Length != 1)
        {
            return Task.FromResult(AuthenticateResult.Fail("Invalid pilot operator credentials."));
        }

        var grant = matching[0];
        var claims = new[]
        {
            new Claim(TenantClaim, grant.TenantId.ToString()),
            new Claim(BranchClaim, grant.BranchId.ToString()),
            new Claim(CounterClaim, grant.CounterId.ToString())
        };
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, SchemeName));
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, SchemeName)));
    }

    private sealed class Grant
    {
        public Guid TenantId { get; set; }
        public Guid BranchId { get; set; }
        public Guid CounterId { get; set; }
        public string? Key { get; set; }
    }
}
