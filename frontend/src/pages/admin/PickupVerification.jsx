import { AdminPage, useStore } from "./AdminUI";
import { getOrders, releasePickupOrder } from "../../services/adminService";
import Pickup from "../staff/Pickup";

export default function PickupVerification() {
  const orders = useStore(getOrders);
  const readyCount = orders.filter(order =>
    order.status === "Ready for Pickup" && order.payment?.state === "paid"
  ).length;

  return (
    <AdminPage
      title="Pickup verification"
      subtitle={`${readyCount} paid ${readyCount === 1 ? "order" : "orders"} ready to release · updates live`}
      className="admin-pickup-page"
    >
      <Pickup orders={orders} onScan={releasePickupOrder} embedded />
    </AdminPage>
  );
}
