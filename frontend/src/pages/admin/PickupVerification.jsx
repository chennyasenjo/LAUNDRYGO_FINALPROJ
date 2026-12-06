import { useCallback, useState } from "react";
import { AdminPage } from "./AdminUI";
import {
  getStaffOrders,
  redeemStaffPickupToken,
  verifyStaffPickupToken,
} from "../../services/staffOrderService.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import Pickup from "../staff/Pickup";

export default function PickupVerification() {
  const [serverOrders, setServerOrders] = useState([]);
  const [serverError, setServerError] = useState("");
  const orders = serverOrders;

  const refreshOrders = useCallback(async () => {
    try {
      setServerOrders(await getStaffOrders());
      setServerError("");
    } catch (error) {
      setServerError(error.message || "Pickup orders could not be loaded.");
    }
  }, []);
  useLiveRefresh(refreshOrders);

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
        onScan={release}
        onVerify={verify}
        embedded
      />
    </AdminPage>
  );
}
