import { useCallback, useEffect, useRef, useState } from "react";

type Watch = (onChange: () => void) => () => void;

export function useQueueResource<T>(read: () => Promise<T>, watch?: Watch, enabled = true) {
  const [state, setState] = useState<{ read: typeof read; value?: T; error?: unknown }>();
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let generation = 0;

    async function refresh() {
      const attempt = ++generation;
      function current() { return active && attempt === generation; }

      try {
        const value = await read();
        if (current()) setState({ read, value });
      } catch (error) {
        if (current()) {
          setState((previous) => ({ read, value: previous?.read === read ? previous.value : undefined, error }));
        }
      }
    }

    refreshRef.current = refresh;
    const unsubscribe = watch?.(() => void refresh());
    void refresh();
    return () => {
      active = false;
      refreshRef.current = async () => {};
      unsubscribe?.();
    };
  }, [read, watch, enabled]);

  const refresh = useCallback(() => refreshRef.current(), []);
  const current = enabled && state?.read === read ? state : undefined;
  return { value: current?.value, error: current?.error, refresh };
}

export function useQueueAction(refresh: () => Promise<void>) {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch {
      setMessage("Tindakan gagal. Coba lagi.");
    } finally {
      await refresh();
      running.current = false;
      setBusy(false);
    }
  }

  return { busy, message, run };
}
