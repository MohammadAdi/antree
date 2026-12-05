using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Antree.Api.Application;
using Antree.Api.Infrastructure;
using Antree.Api.Web;
using FluentValidation;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var connection = builder.Configuration.GetConnectionString("Queue")
    ?? throw new InvalidOperationException("Configure ConnectionStrings:Queue before starting Antree.");

builder.Services.AddDbContext<QueueDb>(options => options
    .UseNpgsql(connection, postgres => postgres.MigrationsHistoryTable("ef_migrations_history"))
    .UseSnakeCaseNamingConvention());
builder.Services.AddScoped<IQueueStore, PostgresQueueStore>();
builder.Services.AddSingleton<IQueueNotifications, SignalRQueueNotifications>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddMediatR(config => config.RegisterServicesFromAssemblyContaining<QueueHandlers>());
builder.Services.AddScoped<IValidator<RegisterTicket>, RegisterTicketValidator>();
builder.Services.AddScoped<IValidator<CallNext>, CallNextValidator>();
builder.Services.AddControllers().AddJsonOptions(options =>
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));
builder.Services.AddProblemDetails();
builder.Services.AddSignalR();
builder.Services.AddAuthentication(PilotAuthentication.SchemeName)
    .AddScheme<AuthenticationSchemeOptions, PilotAuthentication>(PilotAuthentication.SchemeName, _ => { });
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("registration", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();
app.UseExceptionHandler();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<QueueHub>("/hubs/queue");
app.Run();
