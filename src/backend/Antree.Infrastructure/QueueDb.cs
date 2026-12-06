namespace Antree.Infrastructure;

public sealed class QueueDb(DbContextOptions<QueueDb> options) : DbContext(options)
{
    public DbSet<Company> Companies => Set<Company>();
    public DbSet<Branch> Branches => Set<Branch>();
    public DbSet<ServiceQueue> ServiceQueues => Set<ServiceQueue>();
    public DbSet<Counter> Counters => Set<Counter>();
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<StaffAccount> StaffAccounts => Set<StaffAccount>();
    public DbSet<StaffSession> StaffSessions => Set<StaffSession>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Company>(b =>
        {
            b.HasKey(x => x.TenantId);
            b.Property(x => x.Name).HasMaxLength(100);
            b.Property(x => x.CompanyType).HasMaxLength(70).HasDefaultValue("");
            b.Property(x => x.Address).HasMaxLength(200).HasDefaultValue("");
            b.Property(x => x.Email).HasMaxLength(254).HasDefaultValue("");
            b.Property(x => x.Phone).HasMaxLength(40).HasDefaultValue("");
            b.Property(x => x.Website).HasMaxLength(500).HasDefaultValue("");
            b.Property(x => x.LogoUrl).HasMaxLength(500).HasDefaultValue("");
            b.Property(x => x.Theme).HasMaxLength(10).HasDefaultValue("green");
        });

        model.Entity<Branch>(b =>
        {
            b.HasKey(x => new { x.TenantId, x.Id });
            b.Property(x => x.Name).HasMaxLength(100);
            b.Property(x => x.Location).HasMaxLength(100).HasDefaultValue("");
            b.Property(x => x.Address).HasMaxLength(200).HasDefaultValue("");
            b.Property(x => x.Phone).HasMaxLength(40).HasDefaultValue("");
            b.Property(x => x.Email).HasMaxLength(254).HasDefaultValue("");
            b.Property(x => x.Hours).HasMaxLength(140).HasDefaultValue("");
            b.Property(x => x.TimeZone).HasMaxLength(80).HasDefaultValue("Asia/Jakarta");
        });

        model.Entity<StaffAccount>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasOne<Branch>().WithMany().HasForeignKey(x => new { x.TenantId, Id = x.BranchId });
            b.HasIndex(x => x.NormalizedEmail).IsUnique();
            b.HasIndex(x => x.ActivationDigest).IsUnique();
            b.ToTable(t => t.HasCheckConstraint("ck_staff_accounts_scope",
                "(role = 'Owner' AND branch_id IS NULL AND counter_id IS NULL) OR (role <> 'Owner' AND branch_id IS NOT NULL)"));
            b.Property(x => x.ActivationDigest).HasMaxLength(64);
            b.Property(x => x.IsActive).HasDefaultValue(true);
            b.HasOne<Counter>().WithMany().HasForeignKey(x => new { x.TenantId, x.BranchId, x.CounterId });
            b.Property(x => x.NormalizedEmail).HasMaxLength(254);
            b.Property(x => x.Role).HasConversion<string>().HasMaxLength(20);
        });

        model.Entity<StaffSession>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasOne<StaffAccount>().WithMany().HasForeignKey(x => x.AccountId);
            b.HasIndex(x => new { x.AccountId, x.ExpiresAt });
        });

        model.Entity<ServiceQueue>(b =>
        {
            b.HasKey(x => new { x.TenantId, x.BranchId, x.Id });
            b.HasOne<Branch>().WithMany().HasForeignKey(x => new { x.TenantId, Id = x.BranchId });
            b.HasIndex(x => new { x.TenantId, x.BranchId, x.Prefix }).IsUnique();
            b.Property(x => x.Name).HasMaxLength(100);
            b.Property(x => x.Prefix).HasMaxLength(8);
        });

        model.Entity<Counter>(b =>
        {
            b.HasKey(x => new { x.TenantId, x.BranchId, x.Id });
            b.HasAlternateKey(x => new { x.TenantId, x.BranchId, x.ServiceId, x.Id });
            b.HasOne<ServiceQueue>().WithMany()
                .HasForeignKey(x => new { x.TenantId, x.BranchId, Id = x.ServiceId });
            b.Property(x => x.Name).HasMaxLength(100);
        });

        model.Entity<Ticket>(b =>
        {
            b.HasKey(x => new { x.TenantId, x.BranchId, x.Id });
            b.HasOne<ServiceQueue>().WithMany()
                .HasForeignKey(x => new { x.TenantId, x.BranchId, Id = x.ServiceId });
            b.HasOne<Counter>().WithMany()
                .HasForeignKey(x => new { x.TenantId, x.BranchId, x.ServiceId, x.CounterId })
                .HasPrincipalKey(x => new { x.TenantId, x.BranchId, x.ServiceId, x.Id });
            b.HasIndex(x => new { x.TenantId, x.BranchId, x.ServiceId, x.Sequence }).IsUnique();
            b.HasIndex(x => new { x.TenantId, x.BranchId, x.ServiceId, x.Status, x.Sequence });
            b.HasIndex(x => new { x.TenantId, x.BranchId, x.ServiceId, x.RegistrationRequestId }).IsUnique();
            b.HasIndex(x => new { x.TenantId, x.BranchId, x.CounterId, x.DispatchRequestId }).IsUnique();
            b.HasIndex(x => new { x.TenantId, x.BranchId, x.CounterId }).IsUnique()
                .HasFilter("status = 'Called' AND counter_id IS NOT NULL");
            b.HasIndex(x => new { x.TenantId, x.CreatedAt });
            b.HasIndex(x => new { x.TenantId, x.CalledAt });
            b.HasIndex(x => new { x.TenantId, x.CompletedAt });
            b.Property(x => x.Number).HasMaxLength(30);
            b.Property(x => x.CounterName).HasMaxLength(100);
            b.Property(x => x.Status).HasConversion<string>().HasMaxLength(12);
        });
    }
}
