using System.Collections.Generic;
using Npgsql;

namespace Antree.Infrastructure;

internal sealed class PostgresOperatorAccessRepository(QueueDb db) : ScopedRepository(db), IOperatorAccessRepository
{
    public async Task<IReadOnlyList<OperatorView>> List(QueueScope scope, DateTimeOffset now, CancellationToken ct) =>
        await Operators(scope).AsNoTracking().OrderBy(account => account.NormalizedEmail)
            .Select(account => new OperatorView(account.Id, account.NormalizedEmail, account.CounterId,
                Db.Counters.Where(counter => counter.TenantId == account.TenantId && counter.BranchId == account.BranchId &&
                    counter.Id == account.CounterId).Select(counter => counter.Name).SingleOrDefault(),
                account.IsActive && account.CounterId != null ? "active" :
                account.ActivationExpiresAt == null ? "revoked" : account.ActivationExpiresAt > now ? "invited" : "expired"))
            .ToListAsync(ct);

    public async Task<OperatorInvitation> Invite(QueueScope scope, Guid counterId, string email,
        string digest, DateTimeOffset expiresAt, CancellationToken ct)
    {
        await using var tx = await Db.Database.BeginTransactionAsync(ct);
        var counter = await InScope<Counter>(scope).AsNoTracking().SingleOrDefaultAsync(x => x.Id == counterId, ct);
        if (counter is null) return new(InviteOutcome.CounterNotFound, null);

        var account = (await Db.StaffAccounts.FromSqlInterpolated($"""
            SELECT * FROM staff_accounts WHERE normalized_email = {email} FOR UPDATE
            """).ToListAsync(ct)).SingleOrDefault();
        if (account is not null && (account.Role != StaffRole.Operator ||
            account.TenantId != scope.TenantId || account.BranchId != scope.BranchId))
            return new(InviteOutcome.AccountUnavailable, null);

        if (account is null)
        {
            account = new StaffAccount {
                TenantId = scope.TenantId, BranchId = scope.BranchId, NormalizedEmail = email,
                Role = StaffRole.Operator, PasswordHash = "", IsActive = false,
            };
            Db.StaffAccounts.Add(account);
        }

        account.CounterId = counter.Id;
        if (!account.IsActive)
        {
            account.ActivationDigest = digest;
            account.ActivationExpiresAt = expiresAt;
        }

        try
        {
            await Db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        }
        catch (DbUpdateException error) when (error.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return new(InviteOutcome.AccountUnavailable, null);
        }

        return new(account.IsActive ? InviteOutcome.Assigned : InviteOutcome.Invited,
            new OperatorView(account.Id, account.NormalizedEmail, counter.Id, counter.Name, account.IsActive ? "active" : "invited"));
    }

    public async Task<bool> Activate(string digest, string passwordHash, DateTimeOffset now, CancellationToken ct) =>
        await Db.StaffAccounts.Where(account => account.Role == StaffRole.Operator && !account.IsActive &&
                account.ActivationDigest == digest && account.ActivationExpiresAt > now && account.CounterId != null)
            .ExecuteUpdateAsync(update => update
                .SetProperty(account => account.IsActive, true)
                .SetProperty(account => account.PasswordHash, passwordHash)
                .SetProperty(account => account.ActivationDigest, (string?)null)
                .SetProperty(account => account.ActivationExpiresAt, (DateTimeOffset?)null), ct) == 1;

    public async Task<bool> Revoke(QueueScope scope, Guid id, CancellationToken ct)
    {
        var version = Guid.NewGuid();
        return await Operators(scope).Where(account => account.Id == id)
            .ExecuteUpdateAsync(update => update
                .SetProperty(account => account.IsActive, false)
                .SetProperty(account => account.SecurityVersion, version)
                .SetProperty(account => account.CounterId, (Guid?)null)
                .SetProperty(account => account.ActivationDigest, (string?)null)
                .SetProperty(account => account.ActivationExpiresAt, (DateTimeOffset?)null), ct) == 1;
    }

    private IQueryable<StaffAccount> Operators(QueueScope scope) =>
        Db.StaffAccounts.Where(account => account.Role == StaffRole.Operator &&
            account.TenantId == scope.TenantId && account.BranchId == scope.BranchId);
}
