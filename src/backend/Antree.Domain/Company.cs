namespace Antree.Domain;

public sealed class Company
{
    public Guid TenantId { get; init; }
    public required string Name { get; set; }
    public string CompanyType { get; set; } = "";
    public string Address { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Website { get; set; } = "";
    public string LogoUrl { get; set; } = "";
    public string Theme { get; set; } = "green";
}
