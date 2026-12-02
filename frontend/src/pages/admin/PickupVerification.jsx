import { useCallback, useEffect, useState } from "react";
import { AdminPage, useStore } from "./AdminUI";
import { currentAccount, getOrders, releasePickupOrder } from "../../services/adminService";
import {
  getStaffOrders,
  redeemStaffPickupToken,
  verifyStaffPickupToken,
} from "../../services/staffOrderService.js";
import Pickup from "../staff/Pickup";

export default function PickupVerification() {
  const localOrders = useStore(getOrders);
  const isServerOwner = Boolean(currentAccount()?.role === "owner" && currentAccount()?.serverAuth);
  const [serverOrders, setServerOrders] = useState([]);
  const [serverError, setServerError] = useState("");
  const orders = isServerOwner ? serverOrders : localOrders;

  useEffect(() => {
    if (!isServerOwner) return undefined;
    let active = true;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const nextOrders = await getStaffOrders();
        if (active) {
          setServerOrders(nextOrders);
          setServerError("");
        }
      } catch (error) {
        if (active) setServerError(error.message || "Pickup orders could not be loaded.");
      } finally {
        inFlight = false;
      }
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    void refresh();
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("lg-order-updated", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("lg-order-updated", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [isServerOwner]);

  const verify = useCallback(token => verifyStaffPickupToken(token), []);
  const release = useCallback(async token => {
    const result = await redeemStaffPickupToken(token);
    try {
      setServerOrders(await getStaffOrders());
      setServerError("");
    } catch (error) {
      setServerError(error.message || "The order was released, but the pickup list could not be refreshed.");
    }
    return result;
  }, []);

  const readyCount = orders.filter(order =>
    order.status === "Ready for Pickup" && order.payment?.state === "paid"
  ).length;

  return (
    <AdminPage
      title="Pickup verification"
      subtitle={`${readyCount} paid ${readyCount === 1 ? "order" : "orders"} ready to release · updates live`}
      className="admin-pickup-page"
      showNotifications={false}
    >
      {serverError && <p className="ad-notice error" role="alert">{serverError}</p>}
      <Pickup
        orders={orders}
        onScan={isServerOwner ? release : releasePickupOrder}
        onVerify={isServerOwner ? verify : undefined}
        embedded
      />
    </AdminPage>
  );
}
