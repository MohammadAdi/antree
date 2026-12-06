using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Antree.Infrastructure;
using Antree.Api.Web;
using Microsoft.AspNetCore.Authentication;

var provisionOwner = Array.IndexOf(args, "--provision-owner") >= 0;
var provision = Array.IndexOf(args, "--provision-branch-admin") >= 0;
var builder = WebApplication.CreateBuilder(provision || provisionOwner ? [] : args);
var cookieSecurity = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
var connection = builder.Configuration.GetConnectionString("Queue")
    ?? throw new InvalidOperationException("Configure ConnectionStrings:Queue before starting Antree.");

builder.Services.AddQueueApplication();
builder.Services.AddQueueInfrastructure(connection);
builder.Services.AddBranchConfigurationApplication();
builder.Services.AddBranchConfigurationInfrastructure();
builder.Services.AddSingleton<IQueueNotifications, SignalRQueueNotifications>();
builder.Services.AddControllers().AddJsonOptions(options =>
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));
builder.Services.AddProblemDetails();
builder.Services.AddSignalR();
var pilotOrigins = builder.Environment.IsDevelopment()
    ? builder.Configuration.GetSection("Pilot:CorsOrigins").Get<string[]>() ?? []
    : [];
if (pilotOrigins.Length > 0)
{
    builder.Services.AddCors(options => options.AddPolicy("pilot-frontend", policy =>
        policy.WithOrigins(pilotOrigins).WithMethods("GET", "POST").AllowAnyHeader()));
}
builder.Services.AddScoped<StaffCookieEvents>();
builder.Services.AddSingleton<IStaffPasswordHasher, StaffPasswordHasher>();
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
    options.Cookie.Name = "antree.staff.csrf";
    options.Cookie.SecurePolicy = cookieSecurity;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.HttpOnly = true;
});
builder.Services.AddAuthentication(StaffAuthentication.Scheme)
    .AddCookie(StaffAuthentication.Scheme, options =>
    {
        options.Cookie.Name = "antree.staff";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = cookieSecurity;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.SlidingExpiration = false;
        options.EventsType = typeof(StaffCookieEvents);
    })
    .AddScheme<AuthenticationSchemeOptions, PilotAuthentication>(PilotAuthentication.SchemeName, _ => { });
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("staff-sign-in", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
    options.AddPolicy("staff-activation", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
    options.AddPolicy("registration", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();
if (provision || provisionOwner)
{
    Environment.ExitCode = await StaffProvisioning.Run(app.Services, provisionOwner);
    return;
}
app.UseExceptionHandler();
app.UseRouting();
if (pilotOrigins.Length > 0)
{
    app.UseCors("pilot-frontend");
}
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<QueueHub>("/hubs/queue");
app.Run();
