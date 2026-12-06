using Npgsql;

namespace Antree.Infrastructure;

internal sealed class PostgresStaffRepository(QueueDb db) : ScopedRepository(db), IStaffRepository
{
    public Task<StaffAccount?> FindAccount(string normalizedEmail, CancellationToken ct) =>
        Db.StaffAccounts.AsNoTracking().SingleOrDefaultAsync(account => account.NormalizedEmail == normalizedEmail, ct);

    public Task<string?> FindBranchName(QueueScope scope, CancellationToken ct) =>
        Branches(scope).Select(x => x.Name).SingleOrDefaultAsync(ct);

    public Task<bool> CompanyExists(Guid tenant, CancellationToken ct) =>
        Db.Companies.AnyAsync(company => company.TenantId == tenant, ct);

    public async Task<bool> CreateOwner(StaffAccount account, string companyName, CancellationToken ct)
    {
        await using var transaction = await Db.Database.BeginTransactionAsync(ct);
        await Db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO companies (tenant_id, name) VALUES ({account.TenantId}, {companyName})
            ON CONFLICT (tenant_id) DO NOTHING
            """, ct);
        if (!await CreateAccount(account, ct)) return false;
        await transaction.CommitAsync(ct);
        return true;
    }

    public async Task<bool> CreateAccount(StaffAccount account, CancellationToken ct)
    {
        Db.StaffAccounts.Add(account);
        try
        {
            await Db.SaveChangesAsync(ct);
            return true;
        }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return false;
        }
    }

    public async Task CreateSession(StaffSession session, DateTimeOffset now, CancellationToken ct)
    {
        await Db.StaffSessions.Where(x => x.AccountId == session.AccountId && x.ExpiresAt <= now).ExecuteDeleteAsync(ct);
        Db.StaffSessions.Add(session);
        await Db.SaveChangesAsync(ct);
    }

    public Task<StaffContext?> FindSession(Guid sessionId, DateTimeOffset now, CancellationToken ct) =>
        (from session in Db.StaffSessions
         join account in Db.StaffAccounts on session.AccountId equals account.Id
         join branch in Db.Branches on new { account.TenantId, Id = account.BranchId } equals
             new { branch.TenantId, Id = (Guid?)branch.Id } into assignedBranch
         from branch in assignedBranch.DefaultIfEmpty()
         where session.Id == sessionId && session.ExpiresAt > now && account.IsActive && session.SecurityVersion == account.SecurityVersion
         where account.Role == StaffRole.Owner
             ? Db.Companies.Any(company => company.TenantId == account.TenantId)
             : branch != null
         select new StaffContext(account.Id, account.Role, account.TenantId, account.BranchId,
             branch == null ? null : branch.Name, account.CounterId))
        .SingleOrDefaultAsync(ct);

    public async Task DeleteSession(Guid sessionId, CancellationToken ct) =>
        await Db.StaffSessions.Where(x => x.Id == sessionId).ExecuteDeleteAsync(ct);
}
