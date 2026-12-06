namespace Antree.Domain;

public sealed record QueueScope(Guid TenantId, Guid BranchId);

public interface IBranchScopedEntity
{
    Guid TenantId { get; }
    Guid BranchId { get; }
}

public sealed class Branch
{
    public Guid TenantId { get; init; }
    public Guid Id { get; init; }
    public required string Name { get; set; }
    public string Location { get; set; } = "";
    public string Address { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string Hours { get; set; } = "";
    public string TimeZone { get; set; } = "Asia/Jakarta";
}

public sealed class ServiceQueue : IBranchScopedEntity
{
    public Guid TenantId { get; init; }
    public Guid BranchId { get; init; }
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Prefix { get; init; }
    public long NextSequence { get; private set; } = 1;

    public Ticket Issue(Guid requestId, DateTimeOffset now)
    {
        var sequence = NextSequence;
        NextSequence = checked(sequence + 1);
        return new Ticket(this, sequence, requestId, now);
    }
}

public sealed class Counter : IBranchScopedEntity
{
    public Guid TenantId { get; init; }
    public Guid BranchId { get; init; }
    public Guid ServiceId { get; init; }
    public Guid Id { get; init; }
    public required string Name { get; init; }
}

public enum TicketStatus { Waiting, Called, Completed }

public sealed class Ticket : IBranchScopedEntity
{
    private Ticket() { }

    internal Ticket(ServiceQueue service, long sequence, Guid requestId, DateTimeOffset now)
    {
        TenantId = service.TenantId;
        BranchId = service.BranchId;
        ServiceId = service.Id;
        Id = Guid.NewGuid();
        Sequence = sequence;
        Number = FormattableString.Invariant($"{service.Prefix}-{sequence:D3}");
        RegistrationRequestId = requestId;
        CreatedAt = now;
    }

    public Guid TenantId { get; private set; }
    public Guid BranchId { get; private set; }
    public Guid ServiceId { get; private set; }
    public Guid Id { get; private set; }
    public long Sequence { get; private set; }
    public string Number { get; private set; } = null!;
    public Guid RegistrationRequestId { get; private set; }
    public Guid? DispatchRequestId { get; private set; }
    public TicketStatus Status { get; private set; }
    public Guid? CounterId { get; private set; }
    public string? CounterName { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? CalledAt { get; private set; }
    public DateTimeOffset? CompletedAt { get; private set; }

    public void Call(Counter counter, Guid requestId, DateTimeOffset now)
    {
        if (Status != TicketStatus.Waiting || TenantId != counter.TenantId ||
            BranchId != counter.BranchId || ServiceId != counter.ServiceId)
        {
            throw new InvalidOperationException("The ticket is outside this counter's waiting queue.");
        }

        CounterId = counter.Id;
        CounterName = counter.Name;
        DispatchRequestId = requestId;
        CalledAt = now;
        Status = TicketStatus.Called;
    }

    public void Complete(Guid counterId, DateTimeOffset now)
    {
        if (Status != TicketStatus.Called || CounterId != counterId)
        {
            throw new InvalidOperationException("Only the calling counter can complete this ticket.");
        }

        CompletedAt = now;
        Status = TicketStatus.Completed;
    }
}
