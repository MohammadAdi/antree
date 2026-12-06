using FluentValidation;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Antree.Api.Web;

[ApiController]
[Authorize(AuthenticationSchemes = StaffAuthentication.Scheme, Roles = nameof(StaffRole.Owner))]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/staff/owner")]
public sealed class OwnerCompanyController(ISender sender, IAntiforgery antiforgery,
    IValidator<CompanyProfile> companies, IValidator<BranchProfileInput> branches) : ControllerBase
{
    private Guid Tenant => StaffAuthentication.Scope(User).TenantId;

    [HttpGet("company")]
    public async Task<IActionResult> GetCompany(CancellationToken ct) =>
        await sender.Send(new GetCompanyProfile(Tenant), ct) is { } profile ? Ok(profile) : NotFound();

    [HttpPut("company")]
    public async Task<IActionResult> UpdateCompany(CompanyProfile profile, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        var validation = await companies.ValidateAsync(profile, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));
        return await sender.Send(new SaveCompanyProfile(Tenant, profile), ct) is { } saved ? Ok(saved) : NotFound();
    }

    [HttpGet("branches")]
    public async Task<IActionResult> GetBranches(CancellationToken ct) =>
        Ok(await sender.Send(new GetCompanyBranches(Tenant), ct));

    [HttpPost("branches")]
    public async Task<IActionResult> CreateBranch(BranchProfileInput profile, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        var validation = await branches.ValidateAsync(profile, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));
        return await sender.Send(new CreateCompanyBranch(Tenant, profile), ct) is { } saved
            ? StatusCode(StatusCodes.Status201Created, saved)
            : NotFound();
    }

    [HttpPut("branches/{branchId:guid}")]
    public async Task<IActionResult> UpdateBranch(Guid branchId, BranchProfileInput profile, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        var validation = await branches.ValidateAsync(profile, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));
        return await sender.Send(new SaveBranchProfile(new(Tenant, branchId), profile), ct) is { } saved ? Ok(saved) : NotFound();
    }
}

[ApiController]
[Authorize(AuthenticationSchemes = StaffAuthentication.Scheme, Roles = nameof(StaffRole.BranchAdmin))]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/staff/admin/branch-profile")]
public sealed class StaffBranchProfileController(ISender sender, IAntiforgery antiforgery,
    IValidator<BranchProfileInput> validator) : ControllerBase
{
    private QueueScope BranchScope
    {
        get
        {
            var staff = StaffAuthentication.Scope(User);
            return new QueueScope(staff.TenantId, staff.BranchId.GetValueOrDefault());
        }
    }

    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken ct) =>
        await sender.Send(new GetBranchProfile(BranchScope), ct) is { } profile ? Ok(profile) : NotFound();

    [HttpPut]
    public async Task<IActionResult> Update(BranchProfileInput profile, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        var validation = await validator.ValidateAsync(profile, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));
        return await sender.Send(new SaveBranchProfile(BranchScope, profile), ct) is { } saved ? Ok(saved) : NotFound();
    }
}

[ApiController]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/tenants/{tenantId:guid}/branches/{branchId:guid}/identity")]
public sealed class PublicBranchIdentityController(ISender sender) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(Guid tenantId, Guid branchId, CancellationToken ct) =>
        await sender.Send(new GetPublicBranchIdentity(new(tenantId, branchId)), ct) is { } identity ? Ok(identity) : NotFound();
}
