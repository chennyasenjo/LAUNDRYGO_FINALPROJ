import { useEffect, useState } from "react";
import {
  CUSTOMER_UPDATED_EVENT,
  getCurrentCustomer,
} from "../services/authService.js";

export default function useCustomerSession() {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const account = await getCurrentCustomer();
        if (active) {
          setCustomer(account);
          setError("");
        }
      } catch (reason) {
        if (active) {
          setCustomer(null);
          setError(reason instanceof Error ? reason.message : "Could not load customer profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void refresh();
    window.addEventListener(CUSTOMER_UPDATED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      active = false;
      window.removeEventListener(CUSTOMER_UPDATED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return { customer, loading, error };
}
