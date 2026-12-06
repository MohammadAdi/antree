export type CompanyTheme = "Hijau" | "Biru" | "Netral";
export type Company = {
  name: string; type: string; address: string; phone: string;
  email: string; website: string; logo: string; theme: CompanyTheme;
};
export type Branch = {
  id: string; name: string; location: string; address: string;
  phone: string; email: string; hours: string; timeZone?: string;
};
export type AnalyticsReport = {
  issued: number; completed: number; called: number; average: number | null; p90: number | null;
  daily: { day: string; issued: number; completed: number }[];
  branches: { id: string; name: string; metrics: { issued: number; called: number; p90: number | null } }[];
};
export type AnalyticsLoader = (from: string, to: string, branchId: string) => Promise<AnalyticsReport>;
