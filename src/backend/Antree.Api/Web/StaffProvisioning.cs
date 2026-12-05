namespace Antree.Api.Web;

internal static class StaffProvisioning
{
    public static async Task<int> Run(IServiceProvider services)
    {
        var password = Environment.GetEnvironmentVariable("ANTREE_BOOTSTRAP_ADMIN_PASSWORD");
        Environment.SetEnvironmentVariable("ANTREE_BOOTSTRAP_ADMIN_PASSWORD", null);
        var email = Environment.GetEnvironmentVariable("ANTREE_BOOTSTRAP_ADMIN_EMAIL");
        if (!Guid.TryParse(Environment.GetEnvironmentVariable("ANTREE_BOOTSTRAP_TENANT_ID"), out var tenant) ||
            !Guid.TryParse(Environment.GetEnvironmentVariable("ANTREE_BOOTSTRAP_BRANCH_ID"), out var branch) ||
            email is null || password is null)
        {
            Console.Error.WriteLine("Set the tenant ID, branch ID, email and password bootstrap environment variables.");
            return 1;
        }

        await using var scope = services.CreateAsyncScope();
        var sender = scope.ServiceProvider.GetRequiredService<ISender>();
        var result = await sender.Send(new ProvisionBranchAdmin(new QueueScope(tenant, branch), email, password));
        if (result == ProvisionResult.Created)
        {
            Console.WriteLine("Branch Admin created.");
            return 0;
        }

        Console.Error.WriteLine(result switch
        {
            ProvisionResult.BranchNotFound => "The specified tenant and branch pairing does not exist.",
            ProvisionResult.AccountExists => "A staff account already uses that email.",
            _ => "Invalid account details. Use a valid email and a password of at least 12 characters.",
        });
        return 1;
    }
}
