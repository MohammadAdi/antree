namespace Antree.Domain;

public enum StaffRole { BranchAdmin, Operator, Owner }

public sealed class StaffAccount
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid TenantId { get; init; }
    public Guid? BranchId { get; init; }
    public required string NormalizedEmail { get; init; }
    public required string PasswordHash { get; set; }
    public Guid? CounterId { get; set; }
    public bool IsActive { get; set; } = true;
    public Guid SecurityVersion { get; set; }
    public string? ActivationDigest { get; set; }
    public DateTimeOffset? ActivationExpiresAt { get; set; }
    public StaffRole Role { get; init; }
}

public sealed class StaffSession
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid AccountId { get; init; }
    public DateTimeOffset ExpiresAt { get; init; }
    public Guid SecurityVersion { get; init; }
}
