using Antree.Api.Application;
using Antree.Api.Domain;
using MediatR;
using Microsoft.AspNetCore.SignalR;

namespace Antree.Api.Web;

public sealed class QueueHub(ISender sender) : Hub
{
    public async Task WatchTicket(Guid tenantId, Guid branchId, Guid ticketId)
    {
        var scope = new QueueScope(tenantId, branchId);
        var ticket = await sender.Send(new GetTicket(scope, ticketId), Context.ConnectionAborted);
        if (ticket is null) throw new HubException("Ticket not found.");
        await ReplaceGroup("ticket", TicketGroup(scope, ticketId));
    }

    public async Task WatchDisplay(Guid tenantId, Guid branchId)
    {
        var scope = new QueueScope(tenantId, branchId);
        var branch = await sender.Send(new GetBranch(scope), Context.ConnectionAborted);
        if (branch is null) throw new HubException("Branch not found.");
        await ReplaceGroup("display", DisplayGroup(scope));
    }

    private async Task ReplaceGroup(string kind, string group)
    {
        var ct = Context.ConnectionAborted;
        if (Context.Items.TryGetValue(kind, out var previous) && previous is string oldGroup)
        {
            if (oldGroup == group) return;
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, oldGroup, ct);
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, group, ct);
        Context.Items[kind] = group;
    }

    internal static string TicketGroup(QueueScope scope, Guid ticketId) =>
        $"ticket:{scope.TenantId:N}:{scope.BranchId:N}:{ticketId:N}";

    internal static string DisplayGroup(QueueScope scope) => $"display:{scope.TenantId:N}:{scope.BranchId:N}";
}

public sealed class SignalRQueueNotifications(
    IHubContext<QueueHub> hub, ILogger<SignalRQueueNotifications> logger) : IQueueNotifications
{
    public async Task Publish(QueueScope scope, Guid ticketId)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(2));
        try
        {
            await hub.Clients.Groups(QueueHub.TicketGroup(scope, ticketId), QueueHub.DisplayGroup(scope))
                .SendAsync("QueueChanged", timeout.Token);
        }
        catch (Exception exception)
        {
            // The ticket is committed. Clients refresh from the API on reconnect.
            logger.LogWarning(exception, "Queue notification failed after the change committed.");
        }
    }
}
