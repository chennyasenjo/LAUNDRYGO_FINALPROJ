import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdminPage, Pill, statusTone, useToastState } from "./AdminUI";
import {
  getNotifications, getOrders, getOrder,
  markAllRead, markRead,
  peso, fmtDateTime,
  FLOW, PENDING, paymentWaiting,
} from "../../services/adminService";
import "../../styles/admin.css";

/* =====================================================================
   Notifications.jsx  –  split-screen master/detail layout.
   Data, routes, read/dismiss logic reused as-is.
   ===================================================================== */

const TABS = [
  { key: "all",    label: "All" },
  { key: "unread", label: "Unread" },
  { key: "action", label: "Needs action" },
];

/* Type → tile colors (matches the spec's status accent pairs) */
const TYPE_STYLE = {
  booking:  { tile: "#0891B2", fg: "#fff",      accent: "#0891B2" },
  payment:  { tile: "#F59E0B", fg: "#fff",      accent: "#F59E0B" },
  ready:    { tile: "#EDE7FE", fg: "#5B21B6",   accent: "#8B5CF6" },
  released: { tile: "#D1FAE5", fg: "#065F46",   accent: "#10B981" },
  alert:    { tile: "#FEE2E2", fg: "#991B1B",   accent: "#EF4444" },
  system:   { tile: "#CFF0F7", fg: "#0E4F6B",   accent: "#0891B2" },
};

function typeOf(n) {
  return n.type || "system";
}
function typeStyle(n) {
  return TYPE_STYLE[typeOf(n)] || TYPE_STYLE.system;
}

/* ---------- Helpers (existing data only) ---------- */

function orderIdFrom(n) {
  const linkMatch = (n.link || "").match(/orders\/(LG-[\w-]+)/i);
  if (linkMatch) return linkMatch[1];
  const textMatch = (n.text + " " + (n.title || "")).match(/#(LG-[\w-]+)/i);
  if (textMatch) return textMatch[1];
  return null;
}

function orderFor(n, orders) {
  const id = orderIdFrom(n);
  if (!id) return null;
  return orders.find((o) => o.id === id) || null;
}

function initialsOf(name = "") {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}

/* Short relative time: 5m, 17h, 1d */
function fmtShort(iso) {
  if (!iso) return "";
  const t = new Date(iso);
  if (isNaN(t.getTime())) return "";
  const mins = Math.floor((Date.now() - t.getTime()) / 60000);
  if (mins < 1)  return "now";
  if (mins < 60) return mins + "m";
  const h = Math.floor(mins / 60);
  if (h < 24) return h + "h";
  return Math.floor(h / 24) + "d";
}

function dayBucket(iso) {
  const t = new Date(iso);
  if (isNaN(t.getTime())) return "earlier";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const that = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  const diff = (today - that) / 86400000;
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  return "earlier";
}

const GROUP_LABELS = { today: "Today", yesterday: "Yesterday", earlier: "Earlier" };

function safeNum(v) { return typeof v === "number" && !isNaN(v) ? v : 0; }

/* ═══════════════════════════════════════════════════════════════════════
   MAIN
   ═══════════════════════════════════════════════════════════════════════ */

export default function Notifications() {
  const navigate = useNavigate();
  const [toastEl, toast] = useToastState();

  const [items, setItems] = useState(() => enrichItems(getNotifications()));
  const [tab, setTab] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const listRef = useRef(null);

  /* Orders for the detail panel + glance card */
  const [orders, setOrders] = useState(() => getOrders());

  useEffect(() => {
    const refresh = () => {
      setItems(enrichItems(getNotifications()));
      setOrders(getOrders());
    };
    window.addEventListener("lg-admin-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("lg-admin-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const unreadCount = useMemo(() => items.filter((n) => !n.read).length, [items]);
  const actionCount = useMemo(
    () => items.filter((n) => n.needsAction && !n.resolved).length, [items]);
  const counts = { all: items.length, unread: unreadCount, action: actionCount };

  const visible = useMemo(() => {
    if (tab === "unread") return items.filter((n) => !n.read);
    if (tab === "action") return items.filter((n) => n.needsAction && !n.resolved);
    return items;
  }, [items, tab]);

  /* First notification pre-selected on desktop */
  useEffect(() => {
    if (selectedId === null && visible.length > 0 && !isMobile()) {
      setSelectedId(visible[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const selected    = items.find((n) => n.id === selectedId) || null;
  const selOrder    = selected ? orderFor(selected, orders) : null;

  /* ---------- Existing read/dismiss/open logic ---------- */
  function handleMarkRead(id) {
    markRead(id);
    setItems(enrichItems(getNotifications()));
  }
  function handleMarkAllRead() {
    markAllRead();
    setItems(enrichItems(getNotifications()));
    toast("All notifications marked as read.");
  }
  function dismiss(id) {
    setItems((prev) => prev.filter((n) => n.id !== id));
    if (selectedId === id) setSelectedId(null);
    toast("Notification dismissed.");
  }
  function openLink(n) {
    handleMarkRead(n.id);
    if (n.link) navigate(n.link);
  }
  function openOrder(order) {
    if (selected) handleMarkRead(selected.id);
    navigate("/admin/orders/" + order.id);
  }

  /* ---------- Selection ---------- */
  function select(n) {
    setSelectedId(n.id);
    if (!n.read) handleMarkRead(n.id);
    if (isMobile()) setDrawerOpen(true);
  }

  function onKeyNav(e) {
    if (!visible.length) return;
    const idx = visible.findIndex((n) => n.id === selectedId);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown"
        ? Math.min(idx + 1, visible.length - 1)
        : Math.max(idx - 1, 0);
      select(visible[next < 0 ? 0 : next]);
    }
  }

  /* Date-grouped rows */
  const grouped = useMemo(() => {
    const g = { today: [], yesterday: [], earlier: [] };
    visible.forEach((n) => g[dayBucket(n.at)].push(n));
    return g;
  }, [visible]);

  return (
    <AdminPage
      title="Notifications"
      subtitle={unreadCount + " unread · " + actionCount + " need" + (actionCount === 1 ? "s" : "") + " action"}
      actions={
        unreadCount > 0 && (
          <button type="button" className="ad-btn ghost small" onClick={handleMarkAllRead}>
            Mark all as read
          </button>
        )
      }
    >
      <div className="ad-nt-layout">
        {/* ── LEFT: master list ─────────────────────────────────── */}
        <div className="ad-nt-list-col" ref={listRef} onKeyDown={onKeyNav}>
          {/* Filter tabs */}
          <div className="ad-chips" role="tablist" aria-label="Filter notifications">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={"ad-chip" + (tab === t.key ? " on" : "")}
                onClick={() => setTab(t.key)}
              >
                {t.label} <em>{counts[t.key]}</em>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="ad-notif-empty">
              {tab === "unread"
                ? "You're all caught up."
                : tab === "action"
                ? "Nothing needs your action right now."
                : "No notifications yet."}
            </p>
          ) : (
            <ul className="ad-nt-list" role="listbox" aria-label="Notifications">
              {["today", "yesterday", "earlier"].map((bucket) =>
                grouped[bucket].length === 0 ? null : (
                  <li key={bucket} className="ad-nt-group">
                    <div className="ad-nt-group-label">{GROUP_LABELS[bucket]}</div>
                    <ul>
                      {grouped[bucket].map((n) => {
                        const st  = typeStyle(n);
                        const ord = orderFor(n, orders);
                        const isSel = n.id === selectedId;
                        return (
                          <li key={n.id}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={isSel}
                              aria-current={isSel ? "true" : undefined}
                              className={
                                "ad-nt-row" +
                                (!n.read ? " unread" : "") +
                                (isSel ? " sel" : "")
                              }
                              style={isSel ? { borderColor: st.accent } : undefined}
                              onClick={() => select(n)}
                            >
                              <span
                                className={"ad-nt-tile t-" + typeOf(n)}
                                aria-hidden="true"
                              >
                                {typeIcon(typeOf(n))}
                              </span>

                              <span className="ad-nt-row-body">
                                <span className="ad-nt-row-top">
                                  <span className="ad-nt-row-title">{n.title}</span>
                                  <span className="ad-nt-row-time">{fmtShort(n.at)}</span>
                                </span>
                                <span className="ad-nt-row-sub">
                                  {ord
                                    ? ord.customer + " · #" + ord.id
                                    : (n.text || "").slice(0, 60)}
                                </span>
                                {n.needsAction && !n.resolved && (
                                  <span className="ad-nt-pill">Needs action</span>
                                )}
                              </span>

                              {!n.read && (
                                <span className="ad-nt-dot" aria-label="Unread" />
                              )}

                              <span
                                className="ad-nt-x"
                                role="button"
                                tabIndex={-1}
                                aria-label={"Dismiss " + n.title}
                                onClick={(e) => { e.stopPropagation(); dismiss(n.id); }}
                              >
                                ×
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                )
              )}
            </ul>
          )}
        </div>

        {/* ── RIGHT: detail panel ───────────────────────────────── */}
        <aside
          className={"ad-nt-panel" + (drawerOpen ? " open" : "")}
          aria-live="polite"
          aria-label="Notification detail"
        >
          {/* Mobile back button */}
          <button type="button" className="ad-nt-back" onClick={() => setDrawerOpen(false)}>
            ← Back
          </button>

          {drawerOpen && <div className="ad-nt-backdrop" onClick={() => setDrawerOpen(false)} />}

          {visible.length === 0 ? (
            <CaughtUp />
          ) : !selected ? (
            <GlanceCard orders={orders} />
          ) : (
            <DetailPanel
              n={selected}
              order={selOrder}
              orders={orders}
              onDismiss={() => dismiss(selected.id)}
              onOpenLink={() => openLink(selected)}
              onOpenOrder={() => (selOrder ? openOrder(selOrder) : openLink(selected))}
            />
          )}
        </aside>
      </div>

      {toastEl}
    </AdminPage>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   DETAIL PANEL
   ═══════════════════════════════════════════════════════════════════════ */

function DetailPanel({ n, order, orders, onDismiss, onOpenLink, onOpenOrder }) {
  const type = typeOf(n);

  return (
    <div className="ad-nt-detail">
      {/* 1. Header */}
      <div className="ad-nt-d-head">
        <div className="ad-nt-d-id">
          <span className="ad-nt-d-eyebrow">Order</span>
          <span className="ad-nt-d-num">#{order ? order.id : orderIdFrom(n) || "—"}</span>
        </div>
        {order && (
          <Pill tone={statusTone(order.status)}>{order.status}</Pill>
        )}
        <button
          type="button"
          className="ad-nt-d-dismiss"
          aria-label="Dismiss notification"
          onClick={onDismiss}
          title="Dismiss notification"
        >
          ×
        </button>
      </div>

      {order ? (
        <>
          {/* 2. Customer strip */}
          <div className="ad-nt-d-cust">
            <span className="ad-nt-d-avatar" aria-hidden="true">
              {initialsOf(order.customer)}
            </span>
            <div className="ad-nt-d-cust-body">
              <span className="ad-nt-d-name">{order.customer}</span>
              {(() => {
                const count = orders.filter((o) => o.customer === order.customer).length;
                return count > 0 ? (
                  <span className="ad-nt-d-meta">{count} order{count !== 1 ? "s" : ""}</span>
                ) : null;
              })()}
            </div>
            {order.phone && (
              <a
                className="ad-nt-d-phone"
                href={"tel:" + order.phone}
                aria-label={"Call " + order.customer}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                     strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-2l-4-2-2 2a14 14 0 0 1-6-6l2-2z" />
                </svg>
              </a>
            )}
          </div>

          {/* 3. Info tiles */}
          <div className="ad-nt-d-tiles">
            <div className="ad-nt-d-tile">
              <span className="ad-nt-d-tile-l">Weight</span>
              <span className="ad-nt-d-tile-v">
                {order.weight ? order.weight + " kg" : "~" + safeNum(order.estWeight) + " kg"}
              </span>
            </div>
            <div className="ad-nt-d-tile">
              <span className="ad-nt-d-tile-l">Service</span>
              <span className="ad-nt-d-tile-v">{order.service}</span>
            </div>
            <div className="ad-nt-d-tile total">
              <span className="ad-nt-d-tile-l">Total</span>
              <span className="ad-nt-d-tile-v">{peso(safeNum(order.total))}</span>
            </div>
          </div>

          {/* 4. Progress tracker (app's real FLOW) */}
          <div className="ad-nt-d-track" aria-label="Order progress">
            {(() => {
              const idx = FLOW.indexOf(order.status);
              const awaiting =
                order.status === PENDING ||
                (paymentWaiting && paymentWaiting(order));
              return FLOW.map((s, i) => {
                const done = idx >= 0 && i < idx;
                const current = i === idx;
                return (
                  <div key={s} className={"ad-nt-d-step" + (done ? " done" : "") + (current ? " cur" : "") + (current && awaiting ? " wait" : "")}>
                    <span className="ad-nt-d-step-dot" aria-hidden="true">
                      {done ? "✓" : current && awaiting ? "◷" : ""}
                    </span>
                    <span className="ad-nt-d-step-l">{s}</span>
                  </div>
                );
              });
            })()}
          </div>

          {/* 5. Type-specific actions */}
          <div className="ad-nt-d-actions">
            {type === "booking" && (
              <button type="button" className="ad-btn primary small" onClick={onOpenLink}>
                Review order
              </button>
            )}
            {type === "payment" && (
              <>
                <button
                  type="button"
                  className="ad-btn small ad-nt-btn-amber"
                  onClick={onOpenLink}
                >
                  Confirm payment
                </button>
                <button type="button" className="ad-btn ghost small" onClick={onOpenOrder}>
                  Open full order
                </button>
              </>
            )}
            {(type === "ready" || type === "released") && (
              <button type="button" className="ad-btn ghost small" onClick={onOpenOrder}>
                Open full order
              </button>
            )}
            {type !== "booking" && type !== "payment" && type !== "ready" && type !== "released" && (
              <button type="button" className="ad-btn ghost small" onClick={onOpenOrder}>
                Open full order
              </button>
            )}
          </div>

          {/* 6. Footer */}
          <button type="button" className="ad-nt-d-foot" onClick={onDismiss}>
            Dismiss notification
          </button>
        </>
      ) : (
        /* Order not found — show only the notification text + link actions */
        <div className="ad-nt-d-noorder">
          <p className="ad-nt-d-text">{n.text}</p>
          {n.link && (
            <button type="button" className="ad-btn ghost small" onClick={onOpenLink}>
              Open link
            </button>
          )}
          <button type="button" className="ad-nt-d-foot" onClick={onDismiss}>
            Dismiss notification
          </button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   EMPTY-STATE PANELS
   ═══════════════════════════════════════════════════════════════════════ */

function GlanceCard({ orders }) {
  const pending = orders.filter((o) => o.status === PENDING).length;
  const ready   = orders.filter((o) => o.status === "Ready for Pickup").length;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const sales = orders
    .filter((o) => o.payment.state === "paid" && o.payment.paidAt)
    .filter((o) => new Date(o.payment.paidAt) >= todayStart)
    .reduce((s, o) => s + safeNum(o.payment.amount), 0);

  const oldest = orders
    .filter((o) => !["Released", "Rejected"].includes(o.status))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(0, 3);

  return (
    <div className="ad-nt-glance">
      <h3>Today at a glance</h3>
      <div className="ad-nt-glance-grid">
        <div><strong>{pending}</strong><span>Pending approval</span></div>
        <div><strong>{ready}</strong><span>Ready for pickup</span></div>
        <div><strong>{peso(sales)}</strong><span>Today's sales</span></div>
      </div>
      {oldest.length > 0 && (
        <>
          <h4>Waiting longest</h4>
          <ul className="ad-nt-glance-list">
            {oldest.map((o) => (
              <li key={o.id}>
                <span>#{o.id}</span>
                <span className="ad-nt-glance-cust">{o.customer}</span>
                <span className="ad-nt-glance-time">{fmtShort(o.createdAt)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function CaughtUp() {
  return (
    <div className="ad-nt-caught">
      <span className="ad-nt-caught-icon" aria-hidden="true">🔔</span>
      <strong>You're all caught up</strong>
      <p>No notifications need your attention right now.</p>
    </div>
  );
}

/* ---------- Shared helpers ---------- */

function isMobile() {
  return typeof window !== "undefined" &&
    window.matchMedia("(max-width: 1023px)").matches;
}

function enrichItems(raw) {
  return raw.map((n) => {
    const type = guessType(n.title);
    // "Needs action" = notifications that require the admin to do something:
    //   booking → Pending Approval needs accept/reject
    //   payment → Payment Waiting needs confirmation
    const needsAction = type === "booking" || type === "payment";
    return {
      needsAction,
      resolved: "",
      type,
      ...n,
    };
  });
}

function guessType(title = "") {
  const t = title.toLowerCase();
  if (t.includes("payment")) return "payment";
  if (t.includes("released")) return "released";
  if (t.includes("pickup") || t.includes("ready")) return "ready";
  if (t.includes("booking") || t.includes("order")) return "booking";
  if (t.includes("warning") || t.includes("rejected") || t.includes("failed")) return "alert";
  return "system";
}

function typeIcon(type) {
  const map = {
    booking:  "🧺",
    payment:  "💰",
    ready:    "📦",
    released: "✅",
    alert:    "⚠️",
    system:   "🔔",
  };
  return map[type] || "🔔";
}
