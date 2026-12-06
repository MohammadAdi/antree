import { StaffAccessError } from "../../staff-access/application/staff-access";
import { staffMutation, staffRequest } from "../../staff-access/infrastructure/http-staff-access";
import type { AnalyticsReport, Branch, Company } from "../domain/company-profile";

const themes = { green: "Hijau", blue: "Biru", neutral: "Netral" } as const;
type ApiCompany = Omit<Company, "type" | "logo" | "theme"> & {
  companyType: string;
  logoUrl: string;
  theme: keyof typeof themes;
};
type ApiAnalytics = Omit<AnalyticsReport, "branches"> & {
  branches: { id: string; name: string; issued: number; called: number; p90: number | null }[];
};

async function json<T>(response: Promise<Response>): Promise<T> {
  const result = await response;
  if (!result.ok) throw new StaffAccessError(result.status);
  return result.json() as Promise<T>;
}

function companyView({ companyType, logoUrl, theme, ...profile }: ApiCompany): Company {
  return { ...profile, type: companyType, logo: logoUrl, theme: themes[theme] };
}

const branchProfile = "admin/branch-profile";

export const profiles = {
  async company() {
    return companyView(await json<ApiCompany>(staffRequest("owner/company")));
  },
  async saveCompany({ type, logo, theme, ...profile }: Company) {
    return companyView(await json<ApiCompany>(staffMutation("owner/company", {
      ...profile, companyType: type, logoUrl: logo, theme: { Hijau: "green", Biru: "blue", Netral: "neutral" }[theme],
    }, "PUT")));
  },
  branches: () => json<Branch[]>(staffRequest("owner/branches")),
  saveOwnerBranch({ id, ...branch }: Branch) {
    return json<Branch>(id
      ? staffMutation(`owner/branches/${encodeURIComponent(id)}`, branch, "PUT")
      : staffMutation("owner/branches", branch));
  },
  branch: () => json<Branch>(staffRequest(branchProfile)),
  saveBranch({ id: _id, ...branch }: Branch) {
    return json<Branch>(staffMutation(branchProfile, branch, "PUT"));
  },
  async analytics(from: string, to: string, branchId: string): Promise<AnalyticsReport> {
    const query = new URLSearchParams({ from, to });
    if (branchId) query.set("branchId", branchId);
    const { branches, ...report } = await json<ApiAnalytics>(staffRequest(`owner/analytics?${query}`));
    return { ...report, branches: branches.map(({ id, name, ...metrics }) => ({ id, name, metrics })) };
  },
};
