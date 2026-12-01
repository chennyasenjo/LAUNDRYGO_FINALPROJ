import { useEffect, useState } from "react";
import { getCustomerOrders as fetchCustomerOrders } from "../services/customerApiService.js";

export default function useCustomerOrders(customer) {
  const [result, setResult] = useState({
    customerId: "",
    orders: [],
    loading: true,
    error: "",
  });
  const customerId = customer?.id == null ? "" : String(customer.id);
  const orders = result.customerId === customerId ? result.orders : [];
  const loading = Boolean(customerId) && (result.customerId !== customerId || result.loading);
  const error = result.customerId === customerId ? result.error : "";

  useEffect(() => {
    let active = true;
    let inFlight = false;
    if (!customerId) return undefined;

    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const nextOrders = await fetchCustomerOrders(customer);
        if (active) {
          setResult({
            customerId,
            orders: nextOrders,
            loading: false,
            error: "",
          });
        }
      } catch (requestError) {
        if (active) {
          setResult((previous) => ({
            customerId,
            orders: previous.customerId === customerId ? previous.orders : [],
            loading: false,
            error: requestError.message || "Unable to load your orders.",
          }));
        }
      } finally {
        inFlight = false;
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
  }, [customer, customerId]);

  return { orders, loading, error };
}
