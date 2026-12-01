import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AdminPage, Icon, ServiceThumb,
  paymentLabel, useStore,
} from "./AdminUI";
import {
  FLOW, GROUPS, PENDING, REJECTED,
  currentAccount, fmtDateTime, getOrders, groupOf, nextStatus, peso,
} from "../../services/adminService";
import { getStaffOrders } from "../../services/staffOrderService.js";
import OrderManage from "./OrderManage.jsx";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX                                     ║
   ║  Order Queue: view all orders, search and filter  ║
   ╚═══════════════════════════════════════════════════╝ */

const PAGE_SIZE = 10;

/* ── Tab dot colors by group ──────────────────────── */
const GROUP_DOT = {
  Pending:    "#F59E0B",
  Accepted:   "#0EA5E9",
  Processing: "#0891B2",
  Ready:      "#16797E",
  Completed:  "#10B981",
  Rejected:   "#EF4444",
};

/* ── Status → 3px top-border accent ──────────────── */
const STATUS_ACCENT = {
  "Pending Approval": "#F59E0B",
  Received:   "#0EA5E9",
  Weighed:    "#0EA5E9",
  Paid:       "#10B981",
  Washing:    "#0891B2",
  Drying:     "#0891B2",
  Folding:    "#0891B2",
  "Ready for Pickup": "#16797E",
  Released:   "#10B981",
  Rejected:   "#EF4444",
};

/* ── Rotating avatar palette ──────────────────────── */
const AVT = [
  ["#CFF0F7","#0E4F6B"],
  ["#E2E8F0","#334155"],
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

/* ── Short relative time ──────────────────────────── */
function fmtRel(iso) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return "just now";
  if (mins < 60) return mins + "m ago";
  const h = Math.floor(mins / 60);
  if (h < 24)  return h + "h ago";
  const d = Math.floor(h / 24);
  return d + "d ago";
}

/* ── "Waiting Nh" label ──────────────────────────── */
const FINISHED = new Set(["Released", "Rejected"]);
const WAIT_THRESHOLD_H = 24;
function waitingLabel(o) {
  /* Never show on finished or rejected orders */
  if (FINISHED.has(o.status) || o.status === "Released") return null;
  const grp = groupOf(o.status);
  if (grp === "Completed" || grp === "Rejected") return null;
  const ts = o.updatedAt || o.createdAt;
  if (!ts) return null;
  const h = Math.floor((Date.now() - new Date(ts).getTime()) / 3600000);
  if (h < WAIT_THRESHOLD_H) return null;
  return "Waiting " + h + "h";
}

/* ── Payment status pill config ──────────────────── */
function PayPill({ state, label }) {
  const cfg = {
    paid:    { bg: "#D1FAE5", color: "#065F46" },
    pending: { bg: "#FEF0D0", color: "#92400E" },
    unpaid:  { bg: "#FEE2E2", color: "#991B1B" },
  };
  const { bg, color } = cfg[state] || { bg: "#EEF2F6", color: "#475569" };
  return (
    <span className="oq-pay-pill" style={{ background: bg, color }}>
      <span className="oq-pay-dot" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

/* ── Progress bar (one segment per FLOW step) ────── */
function ProgressBar({ status }) {
  const idx        = FLOW.indexOf(status);
  const isFinished = status === "Released";
  /* Amber = current step AND staff is blocked (Pending, or payment awaiting) */
  const isAmber    = status === PENDING || status === "Weighed"; // Weighed = awaiting payment
  const doneCount  = isFinished ? FLOW.length : (idx >= 0 ? idx : 0);
  const totalSteps = FLOW.length;

  return (
    <div
      className="oq-progress"
      role="progressbar"
      aria-valuenow={doneCount}
      aria-valuemax={totalSteps}
      aria-label={`Progress: ${doneCount} of ${totalSteps} steps`}
    >
      {FLOW.map((s, i) => {
        /* Finished: every segment is teal */
        if (isFinished) {
          return <span key={s} className="oq-progress-seg" style={{ background: "#0891B2" }} aria-hidden="true" />;
        }
        const done    = idx >= 0 && i < idx;
        const current = i === idx;
        return (
          <span
            key={s}
            className="oq-progress-seg"
            style={{
              background: done
                ? "#0891B2"
                : current && isAmber
                  ? "#F59E0B"
                  : current
                    ? "#0891B2"
                    : "#E3EFF5",
            }}
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
}

/* ── Next-step action button ─────────────────────── */
function ActionBtn({ order }) {
  const id = order.id;
  const st = order.status;
  const pay = order.payment?.state;
  const isWeighed = order.weight > 0;

  // Pending approval
  if (st === PENDING) {
    return (
      <Link to={"/admin/orders/" + id} className="oq-action-btn oq-action-primary"
            aria-label={"Review order #" + id}>
        Review order
      </Link>
    );
  }
  // Awaiting payment confirmation
  if (pay === "pending") {
    return (
      <Link to={"/admin/orders/" + id} className="oq-action-btn oq-action-amber"
            aria-label={"Confirm payment for #" + id}>
        Confirm payment
      </Link>
    );
  }
  // Not weighed yet — weight must come before payment
  if (!isWeighed && pay !== "paid" && st !== "Released" && st !== REJECTED) {
    return (
      <Link to={"/admin/orders/" + id} className="oq-action-btn oq-action-outline"
            aria-label={"Record weight for order #" + id}>
        <Icon name="scale" size={12} /> Record weight
      </Link>
    );
  }
  // Ready for pickup
  if (st === "Ready for Pickup") {
    return (
      <Link to="/admin/pickup" className="oq-action-btn oq-action-primary"
            aria-label={"Scan pickup QR to release order #" + id}>
        Scan pickup QR
      </Link>
    );
  }
  // Active processing stages (move forward)
  const next = nextStatus ? nextStatus(order) : null;
  if (next && st !== "Released" && st !== REJECTED) {
    return (
      <Link to={"/admin/orders/" + id} className="oq-action-btn oq-action-outline"
            aria-label={`Move order #${id} to ${next}`}>
        {next} →
      </Link>
    );
  }
  // Completed / Rejected — no button
  return null;
}

export default function Queue() {
  const [params, setParams] = useSearchParams();
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const localOrders = useStore(getOrders);
  const isServerOwner = currentAccount()?.role === "owner" && currentAccount()?.serverAuth;
  const [serverOrders, setServerOrders] = useState([]);
  const [serverLoading, setServerLoading] = useState(Boolean(isServerOwner));
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (!isServerOwner) return undefined;
    let active = true;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const result = await getStaffOrders();
        if (active) {
          setServerOrders(result);
          setServerError("");
          setServerLoading(false);
        }
      } catch (error) {
        if (active) {
          setServerError(error.message || "Orders could not be loaded from the database.");
          setServerLoading(false);
        }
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

  const orders = isServerOwner ? serverOrders : localOrders;

  const group   = GROUPS.includes(params.get("group")) ? params.get("group") : "All";
  const [query,   setQuery]   = useState("");
  const [sort,    setSort]    = useState("newest");
  const [payment, setPayment] = useState("all");
  const [limit,   setLimit]   = useState(PAGE_SIZE);

  /* ── existing logic, unchanged ─────────────────── */
  const counts = useMemo(() => {
    const c = { All: orders.length };
    orders.forEach((o) => {
      const g = groupOf(o.status);
      c[g] = (c[g] || 0) + 1;
    });
    return c;
  }, [orders]);

  const list    = useMemo(
    () => filterOrders(orders, { group, query, payment, sort }),
    [orders, group, query, payment, sort]
  );
  const visible = list.slice(0, limit);
  const filtersOn = group !== "All" || query.trim() !== "" || payment !== "all";

  function chooseGroup(g) {
    setParams(g === "All" ? {} : { group: g });
    setLimit(PAGE_SIZE);
  }
  function clearFilters() {
    setParams({});
    setQuery("");
    setPayment("all");
    setSort("newest");
    setLimit(PAGE_SIZE);
  }
  function onSearch(e) {
    setQuery(e.target.value.replace(/[^\p{L}\p{N}\s#.'-]/gu, "").slice(0, 50));
    setLimit(PAGE_SIZE);
  }

  return (
    <>
    <AdminPage
      title="Order Queue"
      subtitle={orders.length + " orders in total. Tap an order to manage it."}
      actions={
        <Link to="/admin/pickup" className="ad-btn primary">
          <Icon name="pickup" /> Verify pickup
        </Link>
      }
    >

      {/* ── Filter tabs ──────────────────────────── */}
      <div className="oq-tabs-scroll" role="tablist" aria-label="Order groups">
        {GROUPS.map((g) => {
          const dot = GROUP_DOT[g];
          const on  = group === g;
          return (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={on}
              className={"oq-tab" + (on ? " oq-tab-on" : "")}
              onClick={() => chooseGroup(g)}
            >
              {dot && (
                <span
                  className="oq-tab-dot"
                  style={{ background: on ? "rgba(255,255,255,.8)" : dot }}
                  aria-hidden="true"
                />
              )}
              {g}
              <span
                className="oq-tab-badge"
                style={on ? { background: "rgba(255,255,255,.25)", color: "#fff" } : {}}
              >
                {counts[g] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Toolbar ──────────────────────────────── */}
      <div className="ad-bar oq-toolbar">
        <div className="oq-search-wrap">
          <span className="oq-search-icon" aria-hidden="true">
            <Icon name="search" size={15} />
          </span>
          <input
            type="search"
            className="oq-search-input"
            placeholder="Search order ID, customer or phone"
            aria-label="Search orders"
            value={query}
            onChange={onSearch}
            maxLength={50}
            autoComplete="off"
          />
        </div>

        <select
          className="oq-select"
          aria-label="Payment filter"
          value={payment}
          onChange={(e) => setPayment(e.target.value)}
        >
          <option value="all">All payments</option>
          <option value="unpaid">Unpaid</option>
          <option value="pending">Awaiting confirmation</option>
          <option value="paid">Paid</option>
        </select>

        <select
          className="oq-select"
          aria-label="Sort orders"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="total">Highest total</option>
          <option value="name">Customer A–Z</option>
        </select>
      </div>

      {/* ── Empty / results ──────────────────────── */}
      {serverLoading ? (
        <div className="oq-empty" role="status"><strong>Loading orders…</strong><p>Fetching the current order queue.</p></div>
      ) : serverError ? (
        <div className="oq-empty"><strong>Orders could not be loaded</strong><p>{serverError}</p></div>
      ) : visible.length === 0 ? (
        <div className="oq-empty">
          <span className="oq-empty-icon" aria-hidden="true">
            <Icon name="clipboard" size={28} />
          </span>
          <strong>No orders found</strong>
          <p>
            {filtersOn
              ? "Try a different search or filter."
              : "New bookings will show here."}
          </p>
          {filtersOn && (
            <button type="button" className="ad-btn ghost small" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="ad-muted oq-count" aria-live="polite">
            Showing {visible.length} of {list.length} {list.length === 1 ? "order" : "orders"}
          </p>

          <div className="oq-grid">
            {visible.map((o) => {
              const accent       = STATUS_ACCENT[o.status] || "#0891B2";
              const needsAction  = o.status === PENDING || o.payment?.state === "pending";
              const [avBg, avFg] = avatarStyle(o.customer);
              const isEstimate   = !o.weight;
              const wait         = waitingLabel(o);

              return (
                <article
                  key={o.id}
                  className={"oq-card" + (needsAction ? " oq-card-action" : "")}
                  style={{ "--oq-accent": accent }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open order details for ${o.id}`}
                  onClick={event => {
                    if (event.target.closest("a, button, input, select")) return;
                    setSelectedOrderId(o.id);
                  }}
                  onKeyDown={event => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedOrderId(o.id);
                    }
                  }}
                >
                  {/* Row 1: ID + status + time */}
                  <div className="oq-card-r1">
                    <div className="oq-card-id-group">
                      <span className="oq-card-id">#{o.id}</span>
                      <span className="oq-status-pill" style={{ background: accent + "20", color: accent }}>
                        <span className="oq-status-dot" style={{ background: accent }} aria-hidden="true" />
                        {o.status}
                      </span>
                      {wait && (
                        <span className="oq-wait-label" aria-label={"Waiting " + wait}>{wait}</span>
                      )}
                    </div>
                    <span
                      className="oq-time"
                      title={fmtDateTime(o.createdAt)}
                      aria-label={fmtDateTime(o.createdAt)}
                    >
                      {fmtRel(o.createdAt)}
                    </span>
                  </div>

                  {/* Row 2: avatar + customer + phone */}
                  <div className="oq-card-r2">
                    <span className="oq-avatar" style={{ background: avBg, color: avFg }} aria-hidden="true">
                      {initials(o.customer)}
                    </span>
                    <span className="oq-cust-name">{o.customer}</span>
                    {o.phone && (
                      <a
                        href={"tel:" + o.phone}
                        className="oq-phone"
                        aria-label={"Call " + o.customer + " at " + o.phone}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {o.phone}
                      </a>
                    )}
                  </div>

                  {/* Row 3: service + weight */}
                  <p className="oq-card-service">
                    <ServiceThumb name={o.service} />
                    {o.service}
                    {" · "}
                    {o.weight
                      ? o.weight + " kg"
                      : "~" + o.estWeight + " kg (estimate)"}
                  </p>

                  {/* Row 4: progress bar */}
                  <ProgressBar status={o.status} />

                  {/* Row 5: amount + payment pill + action button */}
                  <div className="oq-card-r5">
                    <div className="oq-card-r5-left">
                      <span className={"oq-amount" + (isEstimate ? " oq-amount-est" : "")}>
                        {isEstimate ? "~" : ""}{peso(o.total)}
                      </span>
                      <PayPill state={o.payment.state} label={paymentLabel(o)} />
                    </div>
                    <div className="oq-card-r5-right">
                      <ActionBtn order={o} />
                    </div>
                  </div>

                </article>
              );
            })}
          </div>

          {/* Load more */}
          {list.length > visible.length && (
            <div className="oq-load-more">
              <button
                type="button"
                className="ad-btn ghost"
                onClick={() => setLimit((n) => n + PAGE_SIZE)}
              >
                Load {Math.min(PAGE_SIZE, list.length - visible.length)} more
              </button>
            </div>
          )}
        </>
      )}

    </AdminPage>
    {selectedOrderId && (
      <OrderManage
        key={selectedOrderId}
        orderId={selectedOrderId}
        isModal
        onClose={() => setSelectedOrderId(null)}
      />
    )}
    </>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC (unchanged)                       ║
   ╚═══════════════════════════════════════════════════╝ */

function filterOrders(orders, { group, query, payment, sort }) {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  const digits = q.replace(/\D/g, "");

  const found = orders.filter((o) => {
    if (group !== "All" && groupOf(o.status) !== group) return false;
    if (payment !== "all" && o.payment.state !== payment) return false;
    if (!q) return true;
    return (
      o.id.toLowerCase().includes(q) ||
      o.customer.toLowerCase().includes(q) ||
      (digits.length >= 3 && o.phone.includes(digits))
    );
  });

  const sorters = {
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    oldest: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    total:  (a, b) => b.total - a.total,
    name:   (a, b) => a.customer.localeCompare(b.customer),
  };
  return [...found].sort(sorters[sort] || sorters.newest);
}
