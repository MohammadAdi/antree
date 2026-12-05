using FluentValidation;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Antree.Api.Web;

[ApiController]
[Route("api/staff")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class StaffController(ISender sender, IAntiforgery antiforgery, IValidator<SignInStaff> validator) : ControllerBase
{
    [HttpGet("antiforgery")]
    public IActionResult GetAntiforgery() =>
        Ok(new { requestToken = antiforgery.GetAndStoreTokens(HttpContext).RequestToken });

    [HttpPost("sign-in")]
    [EnableRateLimiting("staff-sign-in")]
    public async Task<ActionResult<StaffContext>> SignIn(SignInStaff input, CancellationToken ct)
    {
        if (!await HasValidAntiforgeryToken()) return BadRequest();
        var validation = await validator.ValidateAsync(input, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await sender.Send(input, ct);
        if (result is null) return Unauthorized();
        if (StaffAuthentication.SessionId(User) is Guid priorSession)
        {
            await sender.Send(new SignOutStaff(priorSession), ct);
        }

        await HttpContext.SignInAsync(StaffAuthentication.Scheme,
            StaffAuthentication.Principal(result.SessionId, result.Staff),
            new AuthenticationProperties { ExpiresUtc = result.ExpiresAt });
        return Ok(result.Staff);
    }

    [Authorize(AuthenticationSchemes = StaffAuthentication.Scheme)]
    [HttpGet("me")]
    public ActionResult<StaffContext> Me() => Ok(StaffAuthentication.Scope(User));

    [Authorize(AuthenticationSchemes = StaffAuthentication.Scheme)]
    [HttpPost("sign-out")]
    public async Task<IActionResult> SignOutStaffSession(CancellationToken ct)
    {
        if (!await HasValidAntiforgeryToken()) return BadRequest();
        if (StaffAuthentication.SessionId(User) is not Guid sessionId) return Unauthorized();
        await sender.Send(new SignOutStaff(sessionId), ct);
        await HttpContext.SignOutAsync(StaffAuthentication.Scheme);
        return NoContent();
    }

    private async Task<bool> HasValidAntiforgeryToken()
    {
        try
        {
            await antiforgery.ValidateRequestAsync(HttpContext);
            return true;
        }
        catch (AntiforgeryValidationException)
        {
            return false;
        }
    }
}

[ApiController]
[Authorize(AuthenticationSchemes = StaffAuthentication.Scheme, Roles = nameof(StaffRole.BranchAdmin))]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/tenants/{tenantId:guid}/branches/{branchId:guid}/admin/context")]
public sealed class BranchAdminContextController : ControllerBase
{
    [HttpGet]
    public ActionResult<StaffContext> Get(Guid tenantId, Guid branchId)
    {
        var staff = StaffAuthentication.Scope(User);
        if (staff.TenantId != tenantId || staff.BranchId != branchId) return Forbid();
        return Ok(staff);
    }
}
