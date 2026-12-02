import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import useCustomerSession from "../../hooks/useCustomerSession.js";
import useCustomerOrders from "../../hooks/useCustomerOrders.js";
import { getCustomerOrders } from "../../services/customerPortalData.js";
import { peso } from "../../services/adminService.js";

const FILTERS = [
  ["all", "All"],
  ["paid", "Paid"],
  ["unpaid", "Unpaid"],
  ["completed", "Completed"],
];

function transactionDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

export default function PaymentHistoryPage() {
  const navigate = useNavigate();
  const { customer, loading: customerLoading, error: customerError } = useCustomerSession();
  const { orders: storedOrders, loading: ordersLoading, error: ordersError } = useCustomerOrders(customer);
  const [filter, setFilter] = useState("all");
  const orders = useMemo(() => getCustomerOrders(storedOrders, customer), [storedOrders, customer]);
  const shownOrders = useMemo(() => orders.filter((order) => {
    if (filter === "paid") return order.payment?.state === "paid";
    if (filter === "unpaid") return order.payment?.state !== "paid";
    if (filter === "completed") return order.status === "Released";
    return true;
  }), [orders, filter]);
  const loadError = customerError || ordersError;
  const loading = customerLoading || ordersLoading;

  return (
    <CustomerLayout>
      <CustomerPageHeader
        title="Payment History"
        subtitle={`${orders.length} transactions`}
        userName={customer?.name || ""}
        showBackButton
        showBookNow={false}
      />
      <section className="customer-payment-history" aria-label="Payment transactions">
        <div className="customer-payment-history__filters" role="group" aria-label="Filter payment history">
          {FILTERS.map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={filter === key}
              className={filter === key ? "active" : ""}
              onClick={() => setFilter(key)}
            >
              {label}
              <span>{orders.filter((order) => {
                if (key === "paid") return order.payment?.state === "paid";
                if (key === "unpaid") return order.payment?.state !== "paid";
                if (key === "completed") return order.status === "Released";
                return true;
              }).length}</span>
            </button>
          ))}
        </div>

        {loadError ? (
          <p className="customer-payment-history__state is-error" role="alert">{loadError}</p>
        ) : loading ? (
          <p className="customer-payment-history__state" role="status">Loading payment history…</p>
        ) : shownOrders.length ? (
          <section className="customer-payment-history__list" aria-label="Transactions">
            {shownOrders.map((order) => {
              const isPaid = order.payment?.state === "paid";
              const isCompleted = order.status === "Released";
              const amount = order.payment?.amount ?? order.total ?? 0;
              return (
                <article className="customer-payment-history__card" key={order.id}>
                  <div className="customer-payment-history__top">
                    <strong>#{order.id}</strong>
                    <strong>{peso(amount)}</strong>
                  </div>
                  <p className="customer-payment-history__description">
                    {transactionDate(order.createdAt)} · {order.weight || order.estWeight || "—"} kg · {order.service}
                  </p>
                  <div className="customer-payment-history__bottom">
                    <span className={`customer-payment-history__badge ${isPaid ? "is-paid" : "is-unpaid"}`}>
                      {isPaid ? "✓ Paid" : "Unpaid"}
                    </span>
                    {isCompleted && <span className="customer-payment-history__badge is-completed">✓ Completed</span>}
                    <button type="button" onClick={() => navigate(`/orders/${encodeURIComponent(order.id)}`)}>
                      View order
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <section className="customer-payment-history__state">
            <h2>No transactions found</h2>
            <p>{filter === "all" ? "Your payments will appear here when you place an order." : "No transactions match this filter."}</p>
          </section>
        )}
      </section>
    </CustomerLayout>
  );
}
