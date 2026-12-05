using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Antree.Infrastructure;
using Antree.Api.Web;
using Microsoft.AspNetCore.Authentication;

var builder = WebApplication.CreateBuilder(args);
var connection = builder.Configuration.GetConnectionString("Queue")
    ?? throw new InvalidOperationException("Configure ConnectionStrings:Queue before starting Antree.");

builder.Services.AddQueueApplication();
builder.Services.AddQueueInfrastructure(connection);
builder.Services.AddSingleton<IQueueNotifications, SignalRQueueNotifications>();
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
