using Microsoft.Extensions.DependencyInjection;

namespace Antree.Application;

public static class ApplicationServices
{
    public static IServiceCollection AddQueueApplication(this IServiceCollection services)
    {
        services.AddMediatR(config => config.RegisterServicesFromAssemblyContaining<QueueQueryHandlers>());
        services.AddScoped<QueueCommandService>();
        services.AddScoped<IValidator<CompanyProfile>, CompanyProfileValidator>();
        services.AddScoped<IValidator<BranchProfileInput>, BranchProfileValidator>();
        services.AddScoped<IValidator<GetOwnerAnalytics>, OwnerAnalyticsValidator>();
        services.AddScoped<IValidator<RegisterTicket>, RegisterTicketValidator>();
        services.AddScoped<IValidator<CallNext>, CallNextValidator>();
        services.AddScoped<IValidator<SignInStaff>, SignInStaffValidator>();
        services.AddScoped<IValidator<InviteOperator>, InviteOperatorValidator>();
        services.AddScoped<IValidator<ActivateOperator>, ActivateOperatorValidator>();
        return services;
    }
}
