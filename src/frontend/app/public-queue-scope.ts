export type PublicQueueScope = { tenantId: string; branchId: string; ticketId?: string };
export type QueueSearchParams = { tenant?: string | string[]; branch?: string | string[]; ticket?: string | string[] };

export function publicQueueScope({ tenant, branch, ticket }: QueueSearchParams): PublicQueueScope | null | undefined {
  if (tenant === undefined && branch === undefined && ticket === undefined) return undefined;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (typeof tenant !== "string" || typeof branch !== "string" || !uuid.test(tenant) || !uuid.test(branch)) return null;
  if (ticket !== undefined && (typeof ticket !== "string" || !uuid.test(ticket))) return null;
  return { tenantId: tenant, branchId: branch, ticketId: ticket };
}
