import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr";

type HubTarget = { method: "WatchDisplay" | "WatchTicket"; args: string[] };

export function watchQueue(
  url: string,
  getTarget: () => HubTarget | null,
  onChange: () => void,
  onTargetChange?: (refresh: () => void) => () => void,
) {
  let stopped = false;
  let reconnect: ReturnType<typeof setTimeout> | undefined;
  const connection = new HubConnectionBuilder()
    .withUrl(url, { withCredentials: false })
    .withAutomaticReconnect([0, 1000, 3000, 8000])
    .configureLogging(LogLevel.None)
    .build();

  async function subscribe() {
    const target = getTarget();
    try {
      if (target) await connection.invoke(target.method, ...target.args);
    } catch {
      // The HTTP snapshot remains available if the subscription cannot be established.
    } finally {
      if (!stopped) onChange();
    }
  }

  function schedule() {
    clearTimeout(reconnect);
    if (!stopped) reconnect = setTimeout(() => void start(), 5000);
  }

  async function start() {
    if (stopped) return;
    try {
      await connection.start();
      if (!stopped) await subscribe();
    } catch {
      schedule();
    }
  }

  connection.on("QueueChanged", onChange);
  connection.onreconnected(() => subscribe());
  connection.onclose(schedule);
  const unsubscribeTarget = onTargetChange?.(() => void subscribe());
  // Continue reading authoritative snapshots if a websocket or notification is unavailable.
  const refresh = setInterval(onChange, 10000);
  void start();

  return () => {
    stopped = true;
    unsubscribeTarget?.();
    clearTimeout(reconnect);
    clearInterval(refresh);
    connection.off("QueueChanged", onChange);
    void connection.stop();
  };
}
