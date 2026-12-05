using Npgsql;

namespace Antree.Infrastructure;

internal sealed class PostgresBranchConfigurationRepository(QueueDb db)
    : ScopedRepository(db), IBranchConfigurationReadRepository, IBranchConfigurationWriteRepository
{
    public async Task<BranchConfigurationView> Read(QueueScope scope, CancellationToken ct)
    {
        var counters = await InScope<Counter>(scope).AsNoTracking()
            .OrderBy(counter => counter.Name).ThenBy(counter => counter.Id)
            .Select(counter => new ConfiguredCounterView(counter.Id, counter.Name, counter.ServiceId))
            .ToListAsync(ct);
        var services = await InScope<ServiceQueue>(scope).AsNoTracking()
            .OrderBy(service => service.Name).ThenBy(service => service.Prefix)
            .Select(service => new ServiceView(service.Id, service.Name, service.Prefix))
            .ToListAsync(ct);

        return new BranchConfigurationView(services, counters);
    }

    public async Task<ServiceView?> AddService(AddBranchService command, CancellationToken ct)
    {
        var service = new ServiceQueue
        {
            TenantId = command.Scope.TenantId,
            BranchId = command.Scope.BranchId,
            Id = Guid.NewGuid(),
            Name = command.Name,
            Prefix = command.Prefix,
        };

        Db.ServiceQueues.Add(service);
        try
        {
            await Db.SaveChangesAsync(ct);
            return new ServiceView(service.Id, service.Name, service.Prefix);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: "ix_service_queues_tenant_id_branch_id_prefix",
            })
        {
            Db.Entry(service).State = EntityState.Detached;
            return null;
        }
    }

    public async Task<ConfiguredCounterView?> AddCounter(AddBranchCounter command, CancellationToken ct)
    {
        if (!await InScope<ServiceQueue>(command.Scope).AnyAsync(service => service.Id == command.ServiceId, ct))
            return null;

        var counter = new Counter
        {
            TenantId = command.Scope.TenantId,
            BranchId = command.Scope.BranchId,
            Id = Guid.NewGuid(),
            ServiceId = command.ServiceId,
            Name = command.Name,
        };
        Db.Counters.Add(counter);
        await Db.SaveChangesAsync(ct);
        return new ConfiguredCounterView(counter.Id, counter.Name, counter.ServiceId);
    }
}

public static class BranchConfigurationInfrastructureServices
{
    public static IServiceCollection AddBranchConfigurationInfrastructure(this IServiceCollection services)
    {
        services.AddScoped<IBranchConfigurationReadRepository, PostgresBranchConfigurationRepository>();
        services.AddScoped<IBranchConfigurationWriteRepository, PostgresBranchConfigurationRepository>();
        return services;
    }
}
