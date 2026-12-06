using FluentValidation;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Antree.Api.Web;

internal static class StaffCsrf
{
    public static async Task<bool> IsValid(IAntiforgery antiforgery, HttpContext context)
    {
        try
        {
            await antiforgery.ValidateRequestAsync(context);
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
[Route("api/staff/admin/operators")]
public sealed class BranchOperatorsController(
    ISender sender, IAntiforgery antiforgery, IValidator<InviteOperator> validator) : ControllerBase
{
    public sealed record InvitationInput(string Email, Guid CounterId);

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct) =>
        Ok(await sender.Send(new ListOperators(Scope()), ct));

    [HttpPost]
    public async Task<IActionResult> Grant(InvitationInput input, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        var command = new InviteOperator(Scope(), input.CounterId, input.Email);
        var validation = await validator.ValidateAsync(command, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await sender.Send(command, ct);
        var view = new { result.Operator, result.ActivationToken, result.ExpiresAt };
        return result.Outcome switch
        {
            InviteOutcome.Invited => StatusCode(StatusCodes.Status201Created, view),
            InviteOutcome.Assigned => Ok(view),
            InviteOutcome.CounterNotFound => NotFound(),
            _ => Conflict(),
        };
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Revoke(Guid id, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        return await sender.Send(new RevokeOperator(Scope(), id), ct) ? NoContent() : NotFound();
    }

    private QueueScope Scope()
    {
        var staff = StaffAuthentication.Scope(User);
        return new QueueScope(staff.TenantId, staff.BranchId.GetValueOrDefault());
    }
}

[ApiController]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/staff/activate")]
public sealed class OperatorActivationController(
    ISender sender, IAntiforgery antiforgery, IValidator<ActivateOperator> validator) : ControllerBase
{
    [HttpPost]
    [EnableRateLimiting("staff-activation")]
    public async Task<IActionResult> Activate(ActivateOperator command, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        var validation = await validator.ValidateAsync(command, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        if (await sender.Send(command, ct)) return NoContent();
        return Problem(statusCode: 400, title: "The activation link is invalid or has expired.");
    }
}

[ApiController]
[Authorize(AuthenticationSchemes = StaffAuthentication.Scheme, Roles = nameof(StaffRole.Operator))]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/staff/operator/counter")]
public sealed class AssignedCounterController(ISender sender, IAntiforgery antiforgery, IValidator<CallNext> validator)
    : ControllerBase
{
    public sealed record DispatchInput(Guid RequestId);

    [HttpGet]
    public async Task<ActionResult<CounterView>> Get(CancellationToken ct)
    {
        var staff = StaffAuthentication.Scope(User);
        if (staff.CounterId is not Guid id) return Forbid();
        var counter = await sender.Send(new GetCounter(new QueueScope(staff.TenantId, staff.BranchId.GetValueOrDefault()), id), ct);
        return counter is null ? NotFound() : Ok(counter);
    }

    [HttpPost("call-next")]
    public async Task<ActionResult<TicketView>> Call(DispatchInput input, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        var staff = StaffAuthentication.Scope(User);
        if (staff.CounterId is not Guid id) return Forbid();

        var command = new CallNext(new QueueScope(staff.TenantId, staff.BranchId.GetValueOrDefault()), id, input.RequestId);
        var validation = await validator.ValidateAsync(command, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await sender.Send(command, ct);
        if (result is null) return NotFound();
        if (result.Busy) return Problem(statusCode: 409, title: "This counter already has a called ticket.");
        return result.Ticket is null ? NoContent() : Ok(result.Ticket);
    }

    [HttpPost("tickets/{ticketId:guid}/complete")]
    public async Task<ActionResult<TicketView>> Complete(Guid ticketId, CancellationToken ct)
    {
        if (!await StaffCsrf.IsValid(antiforgery, HttpContext)) return BadRequest();
        var staff = StaffAuthentication.Scope(User);
        if (staff.CounterId is not Guid id) return Forbid();

        var result = await sender.Send(new CompleteTicket(new QueueScope(staff.TenantId, staff.BranchId.GetValueOrDefault()), id, ticketId), ct);
        return result.Ticket is null ? NotFound() : Ok(result.Ticket);
    }
}
