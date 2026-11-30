import { useEffect, useState } from "react";
import { getCustomerOrders as fetchCustomerOrders } from "../services/customerApiService.js";

export default function useCustomerOrders(customer) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(Boolean(customer));
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let inFlight = false;
    if (!customer?.id) return undefined;

    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const nextOrders = await fetchCustomerOrders(customer);
        if (active) {
          setOrders(nextOrders);
          setError("");
        }
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load your orders.");
      } finally {
        inFlight = false;
        if (active) setLoading(false);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void refresh();
    };

    void refresh();
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [customer]);

  return { orders, loading, error };
}
