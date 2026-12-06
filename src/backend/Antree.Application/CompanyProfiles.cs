namespace Antree.Application;

public sealed record CompanyProfile(
    string Name, string? CompanyType, string? Address, string? Email, string? Phone,
    string? Website, string? LogoUrl, string Theme);

public sealed record BranchProfileInput(
    string Name, string? Location, string? Address, string? Phone, string? Email, string? Hours, string? TimeZone);
public sealed record BranchProfile(Guid Id, string Name, string Location, string Address,
    string Phone, string Email, string Hours, string TimeZone);
public sealed record PublicBranchIdentity(string CompanyName, string LogoUrl, string Theme, string BranchName, string TimeZone);

public sealed class CompanyProfileValidator : AbstractValidator<CompanyProfile>
{
    public CompanyProfileValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CompanyType).MaximumLength(70);
        RuleFor(x => x.Address).MaximumLength(200);
        RuleFor(x => x.Email).MaximumLength(254).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Phone).MaximumLength(40);
        RuleFor(x => x.Website).MaximumLength(500).Must(IsHttpsUrl);
        RuleFor(x => x.LogoUrl).MaximumLength(500).Must(IsHttpsUrl);
        RuleFor(x => x.Theme).Must(value => value is "green" or "blue" or "neutral");
    }

    private static bool IsHttpsUrl(string? value) => string.IsNullOrWhiteSpace(value) ||
        (Uri.TryCreate(value.Trim(), UriKind.Absolute, out var url) && url.Scheme == Uri.UriSchemeHttps &&
            url.Host.Length > 0 && url.UserInfo.Length == 0);
}

public sealed class BranchProfileValidator : AbstractValidator<BranchProfileInput>
{
    public BranchProfileValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Location).MaximumLength(100);
        RuleFor(x => x.Address).MaximumLength(200);
        RuleFor(x => x.Phone).MaximumLength(40);
        RuleFor(x => x.Email).MaximumLength(254).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Hours).MaximumLength(140);
        RuleFor(x => x.TimeZone).MaximumLength(80).Must(value => string.IsNullOrWhiteSpace(value) ||
            (TimeZoneInfo.TryConvertIanaIdToWindowsId(value.Trim(), out _) &&
                TimeZoneInfo.TryFindSystemTimeZoneById(value.Trim(), out _)));
    }
}

public sealed record GetCompanyProfile(Guid TenantId) : IRequest<CompanyProfile?>;
public sealed record SaveCompanyProfile(Guid TenantId, CompanyProfile Profile) : IRequest<CompanyProfile?>;
public sealed record GetCompanyBranches(Guid TenantId) : IRequest<IReadOnlyList<BranchProfile>>;
public sealed record GetBranchProfile(QueueScope Scope) : IRequest<BranchProfile?>;
public sealed record CreateCompanyBranch(Guid TenantId, BranchProfileInput Profile) : IRequest<BranchProfile?>;
public sealed record SaveBranchProfile(QueueScope Scope, BranchProfileInput Profile) : IRequest<BranchProfile?>;
public sealed record GetPublicBranchIdentity(QueueScope Scope) : IRequest<PublicBranchIdentity?>;

public interface ICompanyProfileRepository
{
    Task<CompanyProfile?> GetCompany(Guid tenant, CancellationToken ct);
    Task<CompanyProfile?> SaveCompany(Guid tenant, CompanyProfile profile, CancellationToken ct);
    Task<IReadOnlyList<BranchProfile>> GetBranches(Guid tenant, CancellationToken ct);
    Task<BranchProfile?> GetBranch(QueueScope scope, CancellationToken ct);
    Task<BranchProfile?> CreateBranch(Guid tenant, BranchProfileInput profile, CancellationToken ct);
    Task<BranchProfile?> SaveBranch(QueueScope scope, BranchProfileInput profile, CancellationToken ct);
    Task<PublicBranchIdentity?> GetIdentity(QueueScope scope, CancellationToken ct);
}

internal sealed class CompanyProfileHandlers(ICompanyProfileRepository repository) :
    IRequestHandler<GetCompanyProfile, CompanyProfile?>, IRequestHandler<SaveCompanyProfile, CompanyProfile?>,
    IRequestHandler<GetCompanyBranches, IReadOnlyList<BranchProfile>>, IRequestHandler<GetBranchProfile, BranchProfile?>,
    IRequestHandler<CreateCompanyBranch, BranchProfile?>, IRequestHandler<SaveBranchProfile, BranchProfile?>,
    IRequestHandler<GetPublicBranchIdentity, PublicBranchIdentity?>
{
    public Task<CompanyProfile?> Handle(GetCompanyProfile request, CancellationToken ct) =>
        repository.GetCompany(request.TenantId, ct);
    public Task<CompanyProfile?> Handle(SaveCompanyProfile request, CancellationToken ct) =>
        repository.SaveCompany(request.TenantId, request.Profile, ct);
    public Task<IReadOnlyList<BranchProfile>> Handle(GetCompanyBranches request, CancellationToken ct) =>
        repository.GetBranches(request.TenantId, ct);
    public Task<BranchProfile?> Handle(GetBranchProfile request, CancellationToken ct) =>
        repository.GetBranch(request.Scope, ct);
    public Task<BranchProfile?> Handle(CreateCompanyBranch request, CancellationToken ct) =>
        repository.CreateBranch(request.TenantId, request.Profile, ct);
    public Task<BranchProfile?> Handle(SaveBranchProfile request, CancellationToken ct) =>
        repository.SaveBranch(request.Scope, request.Profile, ct);
    public Task<PublicBranchIdentity?> Handle(GetPublicBranchIdentity request, CancellationToken ct) =>
        repository.GetIdentity(request.Scope, ct);
}
