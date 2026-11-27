import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminPage, EmptyState, Icon, PaymentModal, Pill, paymentLabel, paymentTone, useStore, useToastState } from "./AdminUI";
import { PAYMENT_METHODS, PENDING, REJECTED, fmtDateTime, getOrders, peso } from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX  (what you see on the screen)       ║
   ║  Payments: view all, confirm paid and edit        ║
   ╚═══════════════════════════════════════════════════╝ */

const TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Needs confirmation" },
  { key: "unpaid", label: "Unpaid" },
  { key: "paid", label: "Paid" },
];

export default function Payments() {
  const orders = useStore(getOrders);
  const [toastEl, toast] = useToastState();

  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState("All");
  const [modal, setModal] = useState(null); // { order, mode }

  // Bookings that are not approved yet, or were rejected, have no payment
  const rows = useMemo(() => orders.filter((o) => o.status !== PENDING && o.status !== REJECTED), [orders]);
  const stats = useMemo(() => buildStats(rows), [rows]);

  const counts = useMemo(() => {
    const c = { all: rows.length, pending: 0, unpaid: 0, paid: 0 };
    rows.forEach((o) => (c[o.payment.state] += 1));
    return c;
  }, [rows]);

  const list = useMemo(() => filterRows(rows, { tab, query, method }), [rows, tab, query, method]);
  const filtersOn = tab !== "all" || query.trim() !== "" || method !== "All";

  // Only letters, numbers, spaces and # . ' - are allowed in the search box
  const onSearch = (e) => setQuery(e.target.value.replace(/[^\p{L}\p{N}\s#.'-]/gu, "").slice(0, 50));

  function clearFilters() {
    setTab("all");
    setQuery("");
    setMethod("All");
  }

  return (
    <AdminPage title="Payments" subtitle="See every payment. Confirm paid orders and fix mistakes.">
      {/* Numbers */}
      <div className="ad-stats">
        <div className="ad-card ad-stat">
          <span className="ad-stat-label">Collected today</span>
          <strong className="ad-stat-value">{peso(stats.today)}</strong>
        </div>
        <div className="ad-card ad-stat">
          <span className="ad-stat-label">Total collected</span>
          <strong className="ad-stat-value">{peso(stats.collected)}</strong>
        </div>
        <div className="ad-card ad-stat">
          <span className="ad-stat-label">Needs confirmation</span>
          <strong className="ad-stat-value">{stats.pending.count}</strong>
          <span className="ad-stat-note">{peso(stats.pending.amount)}</span>
        </div>
        <div className="ad-card ad-stat">
          <span className="ad-stat-label">Unpaid</span>
          <strong className="ad-stat-value">{stats.unpaid.count}</strong>
          <span className="ad-stat-note">{peso(stats.unpaid.amount)}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="ad-chips" role="tablist" aria-label="Payment status">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={"ad-chip" + (tab === t.key ? " on" : "")} onClick={() => setTab(t.key)}>
            {t.label} <em>{counts[t.key]}</em>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="ad-bar">
        <label className="ad-search">
          <Icon name="search" />
          <input type="search" placeholder="Search order ID, customer or reference" aria-label="Search payments" value={query} onChange={onSearch} maxLength={50} autoComplete="off" />
        </label>
        <select aria-label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="All">All methods</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {list.length === 0 ? (
        <EmptyState
          title="No payments found"
          text={filtersOn ? "Try a different search or filter." : "Payments will show here after bookings are accepted."}
          action={
            filtersOn && (
              <button type="button" className="ad-btn ghost small" onClick={clearFilters}>
                Clear filters
              </button>
            )
          }
        />
      ) : (
        <div className="ad-card ad-table-card">
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Method</th>
                  <th className="num">Amount</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th className="act">Action</th>
                </tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link to={"/admin/orders/" + o.id} className="ad-link">
                        #{o.id}
                      </Link>
                    </td>
                    <td>{o.customer}</td>
                    <td>{o.payment.method}</td>
                    <td className="num">{(o.weight ? "" : "~") + peso(o.total)}</td>
                    <td>{o.payment.reference || "—"}</td>
                    <td>
                      <Pill tone={paymentTone(o.payment.state)}>{paymentLabel(o)}</Pill>
                    </td>
                    <td>{fmtDateTime(o.payment.paidAt || o.createdAt)}</td>
                    <td className="act">
                      {o.payment.state === "paid" ? (
                        <button type="button" className="ad-btn ghost small" onClick={() => setModal({ order: o, mode: "edit" })}>
                          Edit
                        </button>
                      ) : o.weight > 0 ? (
                        <button type="button" className="ad-btn primary small" onClick={() => setModal({ order: o, mode: "confirm" })}>
                          Confirm paid
                        </button>
                      ) : (
                        <Link to={"/admin/orders/" + o.id} className="ad-btn ghost small">
                          Weigh first
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pop-up */}
      {modal && (
        <PaymentModal
          // Use the newest copy of the order, not the one from when the pop-up opened
          order={orders.find((o) => o.id === modal.order.id) || modal.order}
          mode={modal.mode}
          onClose={() => setModal(null)}
          onDone={(message) => {
            setModal(null);
            toast(message);
          }}
        />
      )}

      {toastEl}
    </AdminPage>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

function buildStats(rows) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const sum = (list, pick) => list.reduce((s, o) => s + pick(o), 0);
  const paid = rows.filter((o) => o.payment.state === "paid");
  const pending = rows.filter((o) => o.payment.state === "pending");
  const unpaid = rows.filter((o) => o.payment.state === "unpaid");

  return {
    collected: sum(paid, (o) => o.payment.amount),
    today: sum(
      paid.filter((o) => o.payment.paidAt && new Date(o.payment.paidAt) >= startOfToday),
      (o) => o.payment.amount
    ),
    pending: { count: pending.length, amount: sum(pending, (o) => o.total) },
    unpaid: { count: unpaid.length, amount: sum(unpaid, (o) => o.total) },
  };
}

function filterRows(rows, { tab, query, method }) {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  return rows
    .filter((o) => {
      if (tab !== "all" && o.payment.state !== tab) return false;
      if (method !== "All" && o.payment.method !== method) return false;
      if (!q) return true;
      return o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || (o.payment.reference || "").toLowerCase().includes(q);
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
