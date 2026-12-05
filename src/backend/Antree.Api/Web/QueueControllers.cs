using Antree.Api.Application;
using Antree.Api.Domain;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Antree.Api.Web;

[ApiController]
[Route("api/tenants/{tenantId:guid}/branches/{branchId:guid}")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class PublicQueueController(ISender sender, IValidator<RegisterTicket> validator) : ControllerBase
{
    public sealed record Registration(Guid ServiceId, Guid RequestId);

    [HttpGet]
    public async Task<ActionResult<BranchView>> Branch(Guid tenantId, Guid branchId, CancellationToken ct)
    {
        var result = await sender.Send(new GetBranch(new QueueScope(tenantId, branchId)), ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("tickets/{ticketId:guid}")]
    public async Task<ActionResult<TicketView>> Ticket(Guid tenantId, Guid branchId, Guid ticketId, CancellationToken ct)
    {
        var result = await sender.Send(new GetTicket(new QueueScope(tenantId, branchId), ticketId), ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("display")]
    public async Task<ActionResult<DisplayView>> Display(Guid tenantId, Guid branchId, CancellationToken ct)
    {
        var result = await sender.Send(new GetDisplay(new QueueScope(tenantId, branchId)), ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost("tickets")]
    [EnableRateLimiting("registration")]
    public async Task<ActionResult<TicketView>> Register(
        Guid tenantId, Guid branchId, Registration registration, CancellationToken ct)
    {
        var command = new RegisterTicket(new QueueScope(tenantId, branchId), registration.ServiceId, registration.RequestId);
        var validation = await validator.ValidateAsync(command, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await sender.Send(command, ct);
        if (result.Ticket is null) return NotFound();
        return result.Changed
            ? CreatedAtAction(nameof(Ticket), new { tenantId, branchId, ticketId = result.Ticket.Id }, result.Ticket)
            : Ok(result.Ticket);
    }
}

[ApiController]
[Authorize]
[Route("api/tenants/{tenantId:guid}/branches/{branchId:guid}/counters/{counterId:guid}")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class CounterController(ISender sender, IValidator<CallNext> validator) : ControllerBase
{
    public sealed record Dispatch(Guid RequestId);

    [HttpGet]
    public async Task<ActionResult<CounterView>> Counter(Guid tenantId, Guid branchId, Guid counterId, CancellationToken ct)
    {
        if (!MatchesGrant(tenantId, branchId, counterId)) return Forbid();
        var result = await sender.Send(new GetCounter(new QueueScope(tenantId, branchId), counterId), ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost("call-next")]
    public async Task<ActionResult<TicketView>> Call(Guid tenantId, Guid branchId, Guid counterId, Dispatch input, CancellationToken ct)
    {
        if (!MatchesGrant(tenantId, branchId, counterId)) return Forbid();
        var command = new CallNext(new QueueScope(tenantId, branchId), counterId, input.RequestId);
        var validation = await validator.ValidateAsync(command, ct);
        if (!validation.IsValid) return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await sender.Send(command, ct);
        if (result is null) return NotFound();
        if (result.Busy) return Problem(statusCode: 409, title: "This counter already has a called ticket.");
        return result.Ticket is null ? NoContent() : Ok(result.Ticket);
    }

    [HttpPost("tickets/{ticketId:guid}/complete")]
    public async Task<ActionResult<TicketView>> Complete(
        Guid tenantId, Guid branchId, Guid counterId, Guid ticketId, CancellationToken ct)
    {
        if (!MatchesGrant(tenantId, branchId, counterId)) return Forbid();
        var result = await sender.Send(new CompleteTicket(new QueueScope(tenantId, branchId), counterId, ticketId), ct);
        return result.Ticket is null ? NotFound() : Ok(result.Ticket);
    }

    private bool MatchesGrant(Guid tenantId, Guid branchId, Guid counterId) =>
        User.HasClaim(PilotAuthentication.TenantClaim, tenantId.ToString()) &&
        User.HasClaim(PilotAuthentication.BranchClaim, branchId.ToString()) &&
        User.HasClaim(PilotAuthentication.CounterClaim, counterId.ToString());
}
