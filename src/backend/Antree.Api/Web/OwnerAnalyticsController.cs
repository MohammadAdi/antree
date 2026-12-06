using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Antree.Api.Web;

[ApiController]
[Authorize(AuthenticationSchemes = StaffAuthentication.Scheme, Roles = nameof(StaffRole.Owner))]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/staff/owner/analytics")]
public sealed class OwnerAnalyticsController(ISender sender, IValidator<GetOwnerAnalytics> validator) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(DateOnly from, DateOnly to, Guid? branchId, CancellationToken ct)
    {
        var query = new GetOwnerAnalytics(StaffAuthentication.Scope(User).TenantId, from, to, branchId);
        var validation = await validator.ValidateAsync(query, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));
        return await sender.Send(query, ct) is { } result ? Ok(result) : NotFound();
    }
}
