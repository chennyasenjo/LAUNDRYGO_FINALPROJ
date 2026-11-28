import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AdminPage, EmptyState, Icon, PaymentModal,
  paymentLabel, paymentTone, useStore, useToastState,
} from "./AdminUI";
import {
  PAYMENT_METHODS, PENDING, REJECTED,
  fmtDateTime, getOrders, peso,
} from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX                                     ║
   ║  Payments: view all, confirm paid and edit        ║
   ╚═══════════════════════════════════════════════════╝ */

const TABS = [
  { key: "all",     label: "All" },
  { key: "pending", label: "Needs confirmation" },
  { key: "unpaid",  label: "Unpaid" },
  { key: "paid",    label: "Paid" },
];

/* Rotating avatar palette */
const AVT = [
  ["#CFF0F7","#0E4F6B"],
  ["#EDE7FE","#5B21B6"],
  ["#FEF0D0","#92400E"],
  ["#D1FAE5","#065F46"],
];
function avatarStyle(str = "") {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return AVT[h % AVT.length];
}
function initials(name = "") {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}

/* Payment method pill */
function MethodChip({ method }) {
  const cfg = {
    Cash: { bg: "#EEF2F6", color: "#334155", icon: "cash" },
    GCash:{ bg: "#E0F2FE", color: "#075985", icon: "phone" },
    Maya: { bg: "#D1FAE5", color: "#065F46", icon: "phone" },
  };
  const { bg, color, icon } = cfg[method] || cfg.Cash;
  return (
    <span className="pay-method-chip" style={{ background: bg, color }}>
      <Icon name={icon} size={12} /> {method || "Cash"}
    </span>
  );
}

/* Status pill with leading dot */
function PayStatusPill({ state, label }) {
  const cfg = {
    paid:    { bg: "#D1FAE5", color: "#065F46" },
    pending: { bg: "#FEF0D0", color: "#92400E" },
    unpaid:  { bg: "#FEE2E2", color: "#991B1B" },
  };
  const { bg, color } = cfg[state] || { bg: "#EEF2F6", color: "#475569" };
  return (
    <span className="pay-status-pill" style={{ background: bg, color }}>
      <span className="pay-status-dot" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

/* Compact date: "Nov 27 · 6:01 PM" */
function compactDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
         " · " +
         d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export default function Payments() {
  const orders = useStore(getOrders);
  const [toastEl, toast] = useToastState();

  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState("All");
  const [modal, setModal] = useState(null); // { order, mode }

  /* ── existing logic, unchanged ─────────────────── */
  const rows = useMemo(
    () => orders.filter((o) => o.status !== PENDING && o.status !== REJECTED),
    [orders]
  );
  const stats = useMemo(() => buildStats(rows), [rows]);

  const counts = useMemo(() => {
    const c = { all: rows.length, pending: 0, unpaid: 0, paid: 0 };
    rows.forEach((o) => (c[o.payment.state] = (c[o.payment.state] || 0) + 1));
    return c;
  }, [rows]);

  const list = useMemo(
    () => filterRows(rows, { tab, query, method }),
    [rows, tab, query, method]
  );
  const filtersOn = tab !== "all" || query.trim() !== "" || method !== "All";

  const onSearch = (e) =>
    setQuery(e.target.value.replace(/[^\p{L}\p{N}\s#.'-]/gu, "").slice(0, 50));

  function clearFilters() {
    setTab("all");
    setQuery("");
    setMethod("All");
  }

  /* ── stat card data ─────────────────────────────── */
  const paidToday    = rows.filter((o) => {
    if (o.payment.state !== "paid" || !o.payment.paidAt) return false;
    const d = new Date(o.payment.paidAt), s = new Date();
    s.setHours(0,0,0,0);
    return d >= s;
  });
  const todayCount   = paidToday.length;
  const totalCount   = rows.filter((o) => o.payment.state === "paid").length;

  return (
    <AdminPage
      title="Payments"
      subtitle="See every payment. Confirm paid orders and fix mistakes."
    >
      {/* ── Stat cards ──────────────────────────────── */}
      <div className="pay-stat-grid">

        {/* Collected today */}
        <div
          className="pay-stat-card tone-success"
          onClick={() => { setTab("paid"); setQuery(""); setMethod("All"); }}
          style={{ cursor: "pointer" }}
        >
          <div className="pay-stat-tile" style={{ background: "#10B981" }}>
            <Icon name="cash" size={20} />
          </div>
          <div className="pay-stat-body">
            <span className="pay-stat-label">Collected today</span>
            <strong className="pay-stat-num">{peso(stats.today)}</strong>
            <span className="pay-stat-help" style={{ color: "#065F46" }}>
              {todayCount === 0 ? "No payments yet" : todayCount + " payment" + (todayCount !== 1 ? "s" : "")}
            </span>
          </div>
        </div>

        {/* Total collected — hero */}
        <div className="pay-stat-card pay-stat-hero">
          <div className="pay-stat-tile" style={{ background: "rgba(255,255,255,.2)" }}>
            <Icon name="wallet" size={20} />
          </div>
          <div className="pay-stat-body">
            <span className="pay-stat-label">Total collected</span>
            <strong className="pay-stat-num">{peso(stats.collected)}</strong>
            <span className="pay-stat-help" style={{ color: "#CFF0F7" }}>
              {totalCount} paid order{totalCount !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* Needs confirmation */}
        <div
          className="pay-stat-card tone-pending"
          onClick={() => { setTab("pending"); setQuery(""); setMethod("All"); }}
          style={{ cursor: "pointer" }}
        >
          <div className="pay-stat-tile" style={{ background: "#F59E0B" }}>
            <Icon name="clock-check" size={20} />
          </div>
          <div className="pay-stat-body">
            <span className="pay-stat-label">Needs confirmation</span>
            <strong className="pay-stat-num">{stats.pending.count}</strong>
            <span className="pay-stat-help" style={{ color: "#92400E" }}>
              {peso(stats.pending.amount)} waiting
            </span>
          </div>
        </div>

        {/* Unpaid */}
        <div
          className="pay-stat-card tone-danger"
          onClick={() => { setTab("unpaid"); setQuery(""); setMethod("All"); }}
          style={{ cursor: "pointer" }}
        >
          <div className="pay-stat-tile" style={{ background: "#EF4444" }}>
            <Icon name="alert-circle" size={20} />
          </div>
          <div className="pay-stat-body">
            <span className="pay-stat-label">Unpaid</span>
            <strong className="pay-stat-num">{stats.unpaid.count}</strong>
            <span className="pay-stat-help" style={{ color: "#991B1B" }}>
              {peso(stats.unpaid.amount)} outstanding
            </span>
          </div>
        </div>

      </div>

      {/* ── Filter tabs ─────────────────────────────── */}
      <div className="ad-chips" role="tablist" aria-label="Payment status">
        {TABS.map((t) => {
          const isPending = t.key === "pending" && counts.pending > 0;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={"ad-chip" + (tab === t.key ? " on" : "")}
              onClick={() => setTab(t.key)}
            >
              {t.label}{" "}
              <em style={isPending && tab !== t.key ? { background: "#FEF0D0", color: "#92400E" } : {}}>
                {counts[t.key] ?? 0}
              </em>
            </button>
          );
        })}
      </div>

      {/* ── Toolbar: search + method ─────────────────── */}
      <div className="ad-bar pay-toolbar">
        <div className="pay-search-wrap">
          <span className="pay-search-icon" aria-hidden="true">
            <Icon name="search" size={15} />
          </span>
          <input
            type="search"
            className="pay-search-input"
            placeholder="Search order, customer or reference"
            aria-label="Search payments"
            value={query}
            onChange={onSearch}
            maxLength={50}
            autoComplete="off"
          />
        </div>
        <select
          className="pay-select"
          aria-label="Payment method"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
        >
          <option value="All">All methods</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      {/* ── Table / empty state ──────────────────────── */}
      {list.length === 0 ? (
        <div className="pay-empty">
          <span className="pay-empty-icon" aria-hidden="true">
            <Icon name="wallet" size={28} />
          </span>
          <strong>No payments found</strong>
          <p>
            {filtersOn
              ? "Try a different search or filter."
              : "Payments will appear after bookings are accepted."}
          </p>
          {filtersOn && (
            <button type="button" className="ad-btn ghost small" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="pay-table-card">
          <div className="pay-table-scroll">
            <table className="pay-table" aria-label="Payments">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Method</th>
                  <th scope="col" className="pay-col-num">Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="pay-col-act">Action</th>
                </tr>
              </thead>
              <tbody>
                {list.map((o) => {
                  const needsAction = o.payment.state === "pending";
                  const [avBg, avFg] = avatarStyle(o.customer);
                  const isEstimate = !o.weight;
                  return (
                    <tr
                      key={o.id}
                      className={"pay-row" + (needsAction ? " pay-row-action" : "")}
                    >
                      {/* Order + date */}
                      <td className="pay-cell-order">
                        <Link to={"/admin/orders/" + o.id} className="ad-link pay-order-id">
                          #{o.id}
                        </Link>
                        <span className="pay-row-sub">
                          {compactDate(o.payment.paidAt || o.createdAt)}
                        </span>
                      </td>

                      {/* Customer */}
                      <td>
                        <span className="pay-cust">
                          <span className="pay-avatar" style={{ background: avBg, color: avFg }} aria-hidden="true">
                            {initials(o.customer)}
                          </span>
                          <span className="pay-cust-name">{o.customer}</span>
                        </span>
                      </td>

                      {/* Method + reference */}
                      <td>
                        <MethodChip method={o.payment.method} />
                        {o.payment.reference && (
                          <span className="pay-row-sub">{o.payment.reference}</span>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="pay-col-num">
                        <span
                          className={"pay-amount" + (isEstimate ? " pay-amount-est" : "")}
                          aria-label={(isEstimate ? "Estimated " : "") + peso(o.total)}
                        >
                          {isEstimate ? "~" : ""}{peso(o.total)}
                        </span>
                      </td>

                      {/* Status */}
                      <td>
                        <PayStatusPill
                          state={o.payment.state}
                          label={paymentLabel(o)}
                        />
                      </td>

                      {/* Action */}
                      <td className="pay-col-act">
                        {o.payment.state === "paid" ? (
                          <button
                            type="button"
                            className="pay-action-btn pay-action-edit"
                            aria-label={"Edit payment for #" + o.id}
                            title={"Edit payment for #" + o.id}
                            onClick={() => setModal({ order: o, mode: "edit" })}
                          >
                            <Icon name="edit" size={14} />
                          </button>
                        ) : o.weight > 0 ? (
                          <button
                            type="button"
                            className="pay-action-btn pay-action-primary"
                            onClick={() => setModal({ order: o, mode: "confirm" })}
                          >
                            <Icon name="check" size={13} /> Confirm paid
                          </button>
                        ) : (
                          <Link
                            to={"/admin/orders/" + o.id}
                            className="pay-action-btn pay-action-outline"
                          >
                            <Icon name="scale" size={13} /> Weigh first
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal (unchanged) */}
      {modal && (
        <PaymentModal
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
   ║  PART 2 — LOGIC (unchanged)                       ║
   ╚═══════════════════════════════════════════════════╝ */

function buildStats(rows) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const sum = (list, pick) => list.reduce((s, o) => s + pick(o), 0);
  const paid    = rows.filter((o) => o.payment.state === "paid");
  const pending = rows.filter((o) => o.payment.state === "pending");
  const unpaid  = rows.filter((o) => o.payment.state === "unpaid");

  return {
    collected: sum(paid, (o) => o.payment.amount),
    today: sum(
      paid.filter((o) => o.payment.paidAt && new Date(o.payment.paidAt) >= startOfToday),
      (o) => o.payment.amount
    ),
    pending: { count: pending.length, amount: sum(pending, (o) => o.total) },
    unpaid:  { count: unpaid.length,  amount: sum(unpaid,  (o) => o.total) },
  };
}

function filterRows(rows, { tab, query, method }) {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  const filtered = rows.filter((o) => {
    if (tab !== "all" && o.payment.state !== tab) return false;
    if (method !== "All" && o.payment.method !== method) return false;
    if (!q) return true;
    return (
      o.id.toLowerCase().includes(q) ||
      o.customer.toLowerCase().includes(q) ||
      (o.payment.reference || "").toLowerCase().includes(q)
    );
  });

  /* Sort: "Needs action" (pending) rows first in "All" tab */
  return filtered.sort((a, b) => {
    if (tab === "all") {
      const aP = a.payment.state === "pending" ? -1 : 0;
      const bP = b.payment.state === "pending" ? -1 : 0;
      if (aP !== bP) return aP - bP;
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
}
