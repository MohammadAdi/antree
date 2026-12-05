namespace Antree.Application;

internal sealed class QueueCommandService(IQueueWriteRepository repository, IQueueNotifications notifications)
{
    public async Task<MutationResult> Register(RegisterTicket command, CancellationToken ct)
    {
        var result = await repository.Register(command, ct);
        await Publish(command.Scope, result);
        return result;
    }

    public async Task<MutationResult?> Call(CallNext command, CancellationToken ct)
    {
        var result = await repository.Call(command, ct);
        await Publish(command.Scope, result);
        return result;
    }

    public async Task<MutationResult> Complete(CompleteTicket command, CancellationToken ct)
    {
        var result = await repository.Complete(command, ct);
        await Publish(command.Scope, result);
        return result;
    }

    private Task Publish(QueueScope scope, MutationResult? result) =>
        result is { Changed: true, Ticket: { } ticket }
            ? notifications.Publish(scope, ticket.Id)
            : Task.CompletedTask;
}
