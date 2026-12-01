import { useCallback, useEffect, useRef, useState } from "react";
import { getCustomerCatalog } from "../services/customerApiService.js";

export default function useCustomerCatalog() {
  const [catalog, setCatalog] = useState({
    services: [],
    addOns: [],
    loading: true,
    error: "",
  });
  const inFlight = useRef(false);
  const refreshQueued = useRef(false);
  const activeRef = useRef(true);

  const refresh = useCallback(async () => {
    if (inFlight.current) {
      refreshQueued.current = true;
      return;
    }

    inFlight.current = true;
    try {
      const next = await getCustomerCatalog();
      if (activeRef.current) {
        setCatalog({
          services: next.services,
          addOns: next.addOns,
          loading: false,
          error: "",
        });
      }
    } catch (error) {
      if (activeRef.current) {
        setCatalog((current) => ({
          ...current,
          loading: false,
          error: error.message || "The service catalog could not be loaded.",
        }));
      }
    } finally {
      inFlight.current = false;
      if (refreshQueued.current && activeRef.current) {
        refreshQueued.current = false;
        window.setTimeout(() => {
          if (activeRef.current) void refresh();
        }, 0);
      }
    }
  }, []);

  useEffect(() => {
    activeRef.current = true;
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };

    void refresh();
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    window.addEventListener("lg-catalog-updated", refresh);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      activeRef.current = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("lg-catalog-updated", refresh);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [refresh]);

  return { ...catalog, refresh };
}
