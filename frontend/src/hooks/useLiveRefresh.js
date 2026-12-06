import { useEffect, useRef } from "react";

const ORDER_UPDATED_EVENT = "lg-order-updated";

export default function useLiveRefresh(
  refresh,
  {
    enabled = true,
    eventNames = [ORDER_UPDATED_EVENT],
    intervalMs = 5000,
    onError,
  } = {},
) {
  const refreshRef = useRef(refresh);
  const onErrorRef = useRef(onError);
  const inFlight = useRef(false);
  const refreshQueued = useRef(false);
  const queuedTimer = useRef(null);
  const runRef = useRef(null);
  const eventKey = eventNames.join("\0");

  useEffect(() => {
    refreshRef.current = refresh;
    onErrorRef.current = onError;
  }, [refresh, onError]);

  useEffect(() => {
    runRef.current = async () => {
      if (!enabled) return;
      if (inFlight.current) {
        refreshQueued.current = true;
        return;
      }

      inFlight.current = true;
      try {
        await refreshRef.current();
      } catch (error) {
        if (onErrorRef.current) onErrorRef.current(error);
        else console.error("Live refresh failed.", error);
      } finally {
        inFlight.current = false;
        if (refreshQueued.current) {
          refreshQueued.current = false;
          queuedTimer.current = window.setTimeout(() => {
            queuedTimer.current = null;
            if (runRef.current) void runRef.current();
          }, 0);
        }
      }
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    const run = () => {
      if (runRef.current) void runRef.current();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void run();
    };
    const events = eventKey ? eventKey.split("\0") : [];

    void run();
    const timer = window.setInterval(() => void run(), intervalMs);
    window.addEventListener("focus", run);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    events.forEach(eventName => window.addEventListener(eventName, run));

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", run);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      events.forEach(eventName => window.removeEventListener(eventName, run));
      if (queuedTimer.current !== null) {
        window.clearTimeout(queuedTimer.current);
        queuedTimer.current = null;
      }
    };
  }, [enabled, eventKey, intervalMs]);

  return () => runRef.current?.();
}
