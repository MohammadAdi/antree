using FluentValidation;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Antree.Api.Web;

[ApiController]
[Authorize(AuthenticationSchemes = StaffAuthentication.Scheme, Roles = nameof(StaffRole.BranchAdmin))]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/staff/admin")]
public sealed class BranchConfigurationController(
    ISender sender,
    IAntiforgery antiforgery,
    IValidator<AddBranchService> serviceValidator,
    IValidator<AddBranchCounter> counterValidator) : ControllerBase
{
    public sealed record ServiceInput(string Name, string Prefix);
    public sealed record CounterInput(string Name, Guid ServiceId);

    [HttpGet("configuration")]
    public async Task<ActionResult<BranchConfigurationView>> Get(CancellationToken ct) =>
        Ok(await sender.Send(new GetBranchConfiguration(CurrentScope()), ct));

    [HttpPost("services")]
    public async Task<ActionResult<ServiceView>> CreateService(ServiceInput input, CancellationToken ct)
    {
        if (!await HasValidAntiforgeryToken()) return BadRequest();
        var command = new AddBranchService(CurrentScope(), input.Name.Trim(), input.Prefix.Trim().ToUpperInvariant());
        var validation = await serviceValidator.ValidateAsync(command, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var service = await sender.Send(command, ct);
        return service is null
            ? Problem(statusCode: StatusCodes.Status409Conflict, title: "Ticket prefix already exists in this branch.")
            : StatusCode(StatusCodes.Status201Created, service);
    }

    [HttpPost("counters")]
    public async Task<ActionResult<ConfiguredCounterView>> CreateCounter(CounterInput input, CancellationToken ct)
    {
        if (!await HasValidAntiforgeryToken()) return BadRequest();
        var command = new AddBranchCounter(CurrentScope(), input.Name.Trim(), input.ServiceId);
        var validation = await counterValidator.ValidateAsync(command, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var counter = await sender.Send(command, ct);
        return counter is null
            ? NotFound()
            : StatusCode(StatusCodes.Status201Created, counter);
    }

    private QueueScope CurrentScope()
    {
        var staff = StaffAuthentication.Scope(User);
        return new QueueScope(staff.TenantId, staff.BranchId.GetValueOrDefault());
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
