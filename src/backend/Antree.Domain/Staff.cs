namespace Antree.Domain;

public enum StaffRole { BranchAdmin, Operator }

public sealed class StaffAccount
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid TenantId { get; init; }
    public Guid BranchId { get; init; }
    public required string NormalizedEmail { get; init; }
    public required string PasswordHash { get; init; }
    public StaffRole Role { get; init; }
}

public sealed class StaffSession
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid AccountId { get; init; }
    public DateTimeOffset ExpiresAt { get; init; }
}
