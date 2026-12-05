import type { OperatorQueue } from "../application/queue-ports";
import type { Service, Ticket } from "../domain/queue";
import { StaffAccessError } from "../../staff-access/application/staff-access";
import { staffMutation, staffRequest } from "../../staff-access/infrastructure/http-staff-access";

type CounterResponse = { name: string; service: Service; currentTicket: Ticket | null; waitingCount: number };

async function requireSuccess(response: Response) {
  if (!response.ok) throw new StaffAccessError(response.status);
  return response;
}

export function createStaffCounter(): OperatorQueue {
  let dispatchId: string | undefined;
  return {
    async read() {
      const response = await requireSuccess(await staffRequest("operator/counter"));
      const counter: CounterResponse = await response.json();
      return { name: counter.name, serviceName: counter.service.name,
        currentTicket: counter.currentTicket, waitingCount: counter.waitingCount };
    },
    async callNext() {
      dispatchId ??= crypto.randomUUID();
      await requireSuccess(await staffMutation("operator/counter/call-next", { requestId: dispatchId }));
      dispatchId = undefined;
    },
    async complete(ticketId) {
      await requireSuccess(await staffMutation(`operator/counter/tickets/${encodeURIComponent(ticketId)}/complete`));
    },
    watch(onChange) {
      const refresh = setInterval(() => { if (!document.hidden) onChange(); }, 4000);
      function onVisibilityChange() { if (!document.hidden) onChange(); }
      document.addEventListener("visibilitychange", onVisibilityChange);
      return () => {
        clearInterval(refresh);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      };
    },
  };
}
