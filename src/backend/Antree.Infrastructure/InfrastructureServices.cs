namespace Antree.Infrastructure;

public static class InfrastructureServices
{
    public static IServiceCollection AddQueueInfrastructure(this IServiceCollection services, string connectionString)
    {
        services.AddDbContext<QueueDb>(options => options
            .UseNpgsql(connectionString, postgres => postgres.MigrationsHistoryTable("ef_migrations_history"))
            .UseSnakeCaseNamingConvention());
        services.AddScoped<IQueueReadRepository, PostgresQueueReadRepository>();
        services.AddScoped<IQueueWriteRepository, PostgresQueueWriteRepository>();
        services.AddScoped<IStaffRepository, PostgresStaffRepository>();
        services.AddScoped<ICompanyProfileRepository, PostgresCompanyProfileRepository>();
        services.AddScoped<IOwnerAnalyticsRepository, PostgresOwnerAnalyticsRepository>();
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<IOperatorAccessRepository, PostgresOperatorAccessRepository>();
        return services;
    }
}
