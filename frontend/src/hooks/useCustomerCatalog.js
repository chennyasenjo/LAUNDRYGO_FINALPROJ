import { useCallback, useEffect, useRef, useState } from "react";
import { getCustomerCatalog } from "../services/customerApiService.js";
import useLiveRefresh from "./useLiveRefresh.js";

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
  useLiveRefresh(refresh, { eventNames: ["lg-catalog-updated"] });

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, [refresh]);

  return { ...catalog, refresh };
}
