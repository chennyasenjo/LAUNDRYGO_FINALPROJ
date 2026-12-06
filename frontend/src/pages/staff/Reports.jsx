import { useCallback, useMemo, useState } from "react";
import { Metric, PageHeading, PanelHeading } from "./StaffUi";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import { getStaffOrders } from "../../services/staffOrderService.js";
import { addShopDays, shopDayStart } from "../../services/shopTime.js";
import { peso } from "../../services/adminService.js";

const ORDER_STATUSES = [
  "Received",
  "Weighed",
  "Paid",
  "Washing",
  "Drying",
  "Folding",
  "Ready for Pickup",
  "Released",
  "Rejected",
];

export default function Reports() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setOrders(await getStaffOrders());
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Reports could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);
  useLiveRefresh(refresh);

  const metrics = useMemo(() => {
    const start = shopDayStart(new Date());
    const end = start ? addShopDays(start, 1) : null;
    const paidToday = orders.filter(order => {
      const paidAt = order.payment.paidAt ? new Date(order.payment.paidAt) : null;
      return order.payment.state === "paid" && paidAt && start && end
        && paidAt >= start && paidAt < end;
    });
    const activeOrders = orders.filter(order => !["Released", "Rejected"].includes(order.status));

    return {
      paidToday: paidToday.reduce((sum, order) => sum + Number(order.payment.amount || 0), 0),
      orderCountToday: start && end
        ? orders.filter(order => {
          const createdAt = new Date(order.createdAt);
          return createdAt >= start && createdAt < end;
        }).length
        : 0,
      activeCount: activeOrders.length,
      paidCount: orders.filter(order => order.payment.state === "paid").length,
    };
  }, [orders]);

  const statusCounts = useMemo(
    () => ORDER_STATUSES.map(status => ({
      status,
      count: orders.filter(order => order.status === status).length,
    })),
    [orders],
  );

  return (
    <>
      <PageHeading
        eyebrow="SHOP PERFORMANCE"
        title="Reports & Analytics"
        subtitle="Live order and payment totals from the staff queue."
      />
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p role="status">Loading live report data…</p>
      ) : (
        <>
          <div className="metric-grid report-metrics">
            <Metric icon="circle-dollar-sign" tone="teal" label="Payments collected today" value={peso(metrics.paidToday)} />
            <Metric icon="clipboard" tone="green" label="Orders received today" value={metrics.orderCountToday} />
            <Metric icon="trending-up" tone="teal" label="Active orders" value={metrics.activeCount} />
            <Metric icon="circle-dollar-sign" tone="orange" label="Paid orders" value={metrics.paidCount} />
          </div>
          <section className="panel report-popular">
            <PanelHeading title="Live status counts" subtitle="Current order totals by status" />
            {statusCounts.map(({ status, count }) => (
              <div className="popular-row" key={status}>
                <b>{status}</b>
                <span>{count}</span>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}
