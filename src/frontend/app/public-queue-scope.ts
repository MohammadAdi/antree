export type PublicQueueScope = { tenantId: string; branchId: string };
export type QueueSearchParams = { tenant?: string | string[]; branch?: string | string[] };

export function publicQueueScope({ tenant, branch }: QueueSearchParams): PublicQueueScope | null | undefined {
  if (tenant === undefined && branch === undefined) return undefined;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (typeof tenant !== "string" || typeof branch !== "string" || !uuid.test(tenant) || !uuid.test(branch)) return null;
  return { tenantId: tenant, branchId: branch };
}
