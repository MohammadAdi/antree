namespace Antree.Application;

public sealed record AnalyticsDay(DateOnly Day, int Issued, int Completed);
public sealed record AnalyticsBranch(Guid Id, string Name, int Issued, int Called, double? P90);
public sealed record OwnerAnalyticsView(int Issued, int Completed, int Called, double? Average, double? P90,
    IReadOnlyList<AnalyticsDay> Daily, IReadOnlyList<AnalyticsBranch> Branches);
public sealed record GetOwnerAnalytics(Guid TenantId, DateOnly From, DateOnly To, Guid? BranchId) : IRequest<OwnerAnalyticsView?>;

public sealed class OwnerAnalyticsValidator : AbstractValidator<GetOwnerAnalytics>
{
    public OwnerAnalyticsValidator()
    {
        RuleFor(x => x.From).Must(day => day.Year is >= 2000 and <= 9998);
        RuleFor(x => x.To).Must(day => day.Year is >= 2000 and <= 9998);
        RuleFor(x => x.To).Must((request, day) => day.DayNumber - request.From.DayNumber is >= 0 and < 31)
            .WithMessage("Choose an inclusive reporting range of at most 31 days.");
        RuleFor(x => x.BranchId).Must(id => id != Guid.Empty);
    }
}

public interface IOwnerAnalyticsRepository
{
    Task<OwnerAnalyticsView?> Read(GetOwnerAnalytics query, CancellationToken ct);
}

internal sealed class OwnerAnalyticsHandler(IOwnerAnalyticsRepository repository)
    : IRequestHandler<GetOwnerAnalytics, OwnerAnalyticsView?>
{
    public Task<OwnerAnalyticsView?> Handle(GetOwnerAnalytics request, CancellationToken ct) =>
        repository.Read(request, ct);
}
