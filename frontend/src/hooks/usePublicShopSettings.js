import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

export default function usePublicShopSettings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let inFlight = false;

    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const next = await apiRequest("/api/shop-settings");
        if (active) {
          setSettings(next);
          setError("");
        }
      } catch (requestError) {
        if (active) setError(requestError.message || "Shop information is temporarily unavailable.");
      } finally {
        inFlight = false;
        if (active) setLoading(false);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    void refresh();
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("lg-shop-settings-updated", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("lg-shop-settings-updated", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return { settings, loading, error };
}
