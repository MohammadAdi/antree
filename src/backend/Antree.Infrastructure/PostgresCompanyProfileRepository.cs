using System.Collections.Generic;

namespace Antree.Infrastructure;

internal sealed class PostgresCompanyProfileRepository(QueueDb db) : ScopedRepository(db), ICompanyProfileRepository
{
    public async Task<CompanyProfile?> GetCompany(Guid tenant, CancellationToken ct)
    {
        var company = await Db.Companies.AsNoTracking().SingleOrDefaultAsync(x => x.TenantId == tenant, ct);
        return company is null ? null : ToProfile(company);
    }

    public async Task<CompanyProfile?> SaveCompany(Guid tenant, CompanyProfile profile, CancellationToken ct)
    {
        var company = await Db.Companies.SingleOrDefaultAsync(x => x.TenantId == tenant, ct);
        if (company is null) return null;
        company.Name = profile.Name.Trim();
        company.CompanyType = Clean(profile.CompanyType);
        company.Address = Clean(profile.Address);
        company.Email = Clean(profile.Email);
        company.Phone = Clean(profile.Phone);
        company.Website = Clean(profile.Website);
        company.LogoUrl = Clean(profile.LogoUrl);
        company.Theme = profile.Theme;
        await Db.SaveChangesAsync(ct);
        return ToProfile(company);
    }

    public async Task<IReadOnlyList<BranchProfile>> GetBranches(Guid tenant, CancellationToken ct) =>
        await Db.Branches.AsNoTracking().Where(x => x.TenantId == tenant).OrderBy(x => x.Name).ThenBy(x => x.Id)
            .Select(x => new BranchProfile(x.Id, x.Name, x.Location, x.Address, x.Phone, x.Email, x.Hours, x.TimeZone))
            .ToListAsync(ct);

    public async Task<BranchProfile?> GetBranch(QueueScope scope, CancellationToken ct)
    {
        var branch = await Branches(scope).AsNoTracking().SingleOrDefaultAsync(ct);
        return branch is null ? null : ToProfile(branch);
    }

    public async Task<BranchProfile?> CreateBranch(Guid tenant, BranchProfileInput profile, CancellationToken ct)
    {
        if (!await Db.Companies.AnyAsync(company => company.TenantId == tenant, ct)) return null;
        var branch = new Branch { TenantId = tenant, Id = Guid.NewGuid(), Name = profile.Name.Trim() };
        UpdateBranch(branch, profile);
        Db.Branches.Add(branch);
        await Db.SaveChangesAsync(ct);
        return ToProfile(branch);
    }

    public async Task<BranchProfile?> SaveBranch(QueueScope scope, BranchProfileInput profile, CancellationToken ct)
    {
        var branch = await Branches(scope).SingleOrDefaultAsync(ct);
        if (branch is null) return null;
        UpdateBranch(branch, profile);
        await Db.SaveChangesAsync(ct);
        return ToProfile(branch);
    }

    public Task<PublicBranchIdentity?> GetIdentity(QueueScope scope, CancellationToken ct) =>
        (from branch in Branches(scope)
         join company in Db.Companies on branch.TenantId equals company.TenantId into companies
         from company in companies.DefaultIfEmpty()
         select new PublicBranchIdentity(company == null ? "Antree" : company.Name,
             company == null ? "" : company.LogoUrl, company == null ? "green" : company.Theme,
             branch.Name, branch.TimeZone)).SingleOrDefaultAsync(ct);

    private static void UpdateBranch(Branch branch, BranchProfileInput profile)
    {
        branch.Name = profile.Name.Trim();
        branch.Location = Clean(profile.Location);
        branch.Address = Clean(profile.Address);
        branch.Phone = Clean(profile.Phone);
        branch.Email = Clean(profile.Email);
        branch.Hours = Clean(profile.Hours);
        if (!string.IsNullOrWhiteSpace(profile.TimeZone)) branch.TimeZone = profile.TimeZone.Trim();
    }

    private static string Clean(string? value) => value?.Trim() ?? "";
    private static BranchProfile ToProfile(Branch x) => new(x.Id, x.Name, x.Location, x.Address, x.Phone, x.Email, x.Hours, x.TimeZone);
    private static CompanyProfile ToProfile(Company x) => new(x.Name, x.CompanyType, x.Address, x.Email, x.Phone, x.Website, x.LogoUrl, x.Theme);
}
