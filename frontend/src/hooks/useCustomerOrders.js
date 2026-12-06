import { useCallback, useRef, useState } from "react";
import { getCustomerOrders as fetchCustomerOrders } from "../services/customerApiService.js";
import useLiveRefresh from "./useLiveRefresh.js";

export default function useCustomerOrders(customer) {
  const activeCustomerId = useRef("");
  const [result, setResult] = useState({
    customerId: "",
    orders: [],
    loading: true,
    error: "",
  });
  const customerId = customer?.id == null ? "" : String(customer.id);
  activeCustomerId.current = customerId;
  const orders = result.customerId === customerId ? result.orders : [];
  const loading = Boolean(customerId) && (result.customerId !== customerId || result.loading);
  const error = result.customerId === customerId ? result.error : "";

  const refresh = useCallback(async () => {
    if (!customerId) return;
    try {
      const nextOrders = await fetchCustomerOrders(customer);
      if (activeCustomerId.current === customerId) {
        setResult({ customerId, orders: nextOrders, loading: false, error: "" });
      }
    } catch (requestError) {
      if (activeCustomerId.current === customerId) {
        setResult(previous => ({
          customerId,
          orders: previous.customerId === customerId ? previous.orders : [],
          loading: false,
          error: requestError.message || "Unable to load your orders.",
        }));
      }
    }
  }, [customer, customerId]);
  useLiveRefresh(refresh, { enabled: Boolean(customerId) });

  return { orders, loading, error };
}
