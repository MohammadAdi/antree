using Microsoft.Extensions.DependencyInjection;

namespace Antree.Application;

public sealed record ConfiguredCounterView(Guid Id, string Name, Guid ServiceId);
public sealed record BranchConfigurationView(
    IReadOnlyList<ServiceView> Services, IReadOnlyList<ConfiguredCounterView> Counters);

public sealed record GetBranchConfiguration(QueueScope Scope) : IRequest<BranchConfigurationView>;
public sealed record AddBranchService(QueueScope Scope, string Name, string Prefix) : IRequest<ServiceView?>;
public sealed record AddBranchCounter(QueueScope Scope, string Name, Guid ServiceId) : IRequest<ConfiguredCounterView?>;

public interface IBranchConfigurationReadRepository
{
    Task<BranchConfigurationView> Read(QueueScope scope, CancellationToken ct);
}

public interface IBranchConfigurationWriteRepository
{
    Task<ServiceView?> AddService(AddBranchService command, CancellationToken ct);
    Task<ConfiguredCounterView?> AddCounter(AddBranchCounter command, CancellationToken ct);
}

public sealed class AddBranchServiceValidator : AbstractValidator<AddBranchService>
{
    public AddBranchServiceValidator()
    {
        RuleFor(command => command.Name).NotEmpty().MaximumLength(100);
        RuleFor(command => command.Prefix).NotEmpty().Matches("^[A-Z0-9]{1,8}$")
            .WithMessage("Use 1–8 letters or digits for the ticket prefix.");
    }
}

public sealed class AddBranchCounterValidator : AbstractValidator<AddBranchCounter>
{
    public AddBranchCounterValidator()
    {
        RuleFor(command => command.Name).NotEmpty().MaximumLength(100);
        RuleFor(command => command.ServiceId).NotEmpty();
    }
}

internal sealed class BranchConfigurationQueryHandler(IBranchConfigurationReadRepository repository)
    : IRequestHandler<GetBranchConfiguration, BranchConfigurationView>
{
    public Task<BranchConfigurationView> Handle(GetBranchConfiguration request, CancellationToken ct) =>
        repository.Read(request.Scope, ct);
}

internal sealed class BranchConfigurationCommandHandlers(IBranchConfigurationWriteRepository repository)
    : IRequestHandler<AddBranchService, ServiceView?>, IRequestHandler<AddBranchCounter, ConfiguredCounterView?>
{
    public Task<ServiceView?> Handle(AddBranchService request, CancellationToken ct) => repository.AddService(request, ct);
    public Task<ConfiguredCounterView?> Handle(AddBranchCounter request, CancellationToken ct) => repository.AddCounter(request, ct);
}

public static class BranchConfigurationApplicationServices
{
    public static IServiceCollection AddBranchConfigurationApplication(this IServiceCollection services)
    {
        services.AddScoped<IValidator<AddBranchService>, AddBranchServiceValidator>();
        services.AddScoped<IValidator<AddBranchCounter>, AddBranchCounterValidator>();
        return services;
    }
}
