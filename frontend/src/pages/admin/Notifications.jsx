import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdminPage, useToastState } from "./AdminUI";
import { getNotifications, markAllRead, markRead } from "../../services/adminService";
import "../../styles/admin.css";

/* =====================================================================
   Notifications.jsx  –  LaundryGo Admin Notifications
   Uses AdminPage frame → consistent sidebar navigation.
   Uses admin.css for all styling (no inline <style>).
   ===================================================================== */

const TABS = [
  { key: "all",    label: "All" },
  { key: "unread", label: "Unread" },
  { key: "action", label: "Needs action" },
];

export default function Notifications() {
  const navigate   = useNavigate();
  const [toastEl, toast] = useToastState();

  // Pull live notifications from adminService (localStorage-backed)
  const [items, setItems] = useState(() => enrichItems(getNotifications()));
  const [tab,   setTab]   = useState("all");

  // Refresh if another page writes a notification
  useEffect(() => {
    const refresh = () => setItems(enrichItems(getNotifications()));
    window.addEventListener("lg-admin-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("lg-admin-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const unreadCount = useMemo(() => items.filter((n) => !n.read).length, [items]);
  const actionCount = useMemo(() => items.filter((n) => n.needsAction && !n.resolved).length, [items]);
  const counts      = { all: items.length, unread: unreadCount, action: actionCount };

  const visible = useMemo(() => {
    if (tab === "unread") return items.filter((n) => !n.read);
    if (tab === "action") return items.filter((n) => n.needsAction && !n.resolved);
    return items;
  }, [items, tab]);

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
    // Filter locally (service doesn't expose delete, so we just hide in UI)
    setItems((prev) => prev.filter((n) => n.id !== id));
  }

  function resolve(n, result) {
    setItems((prev) =>
      prev.map((x) => (x.id === n.id ? { ...x, resolved: result, read: true } : x))
    );
    markRead(n.id);
    toast("Booking " + result.toLowerCase() + ".");
  }

  function open(n) {
    handleMarkRead(n.id);
    if (n.link) navigate(n.link);
  }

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
      {/* Tabs */}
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

      {/* Notification list */}
      {visible.length === 0 ? (
        <p className="ad-notif-empty">
          {tab === "unread"
            ? "You're all caught up."
            : tab === "action"
            ? "Nothing needs your action right now."
            : "No notifications yet."}
        </p>
      ) : (
        <ul className="ad-notif-list">
          {visible.map((n) => {
            const pending = n.needsAction && !n.resolved;
            return (
              <li key={n.id}>
                <article
                  className={"ad-notif-card" + (!n.read ? " unread" : "") + (pending ? " pending" : "")}
                  onClick={() => !n.read && handleMarkRead(n.id)}
                >
                  <span className={"ad-notif-icon " + (n.type || "system")} aria-hidden="true">
                    {typeIcon(n.type)}
                  </span>

                  <div className="ad-notif-body">
                    <div className="ad-notif-top">
                      <h3 className="ad-notif-title">{n.title}</h3>
                      <span className="ad-notif-time">{fmtRelative(n.at)}</span>
                    </div>
                    <p className="ad-notif-text">{n.text}</p>

                    <div className="ad-notif-actions">
                      {pending && (
                        <>
                          <button
                            type="button"
                            className="ad-notif-btn approve"
                            onClick={(e) => { e.stopPropagation(); resolve(n, "Approved"); }}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="ad-notif-btn decline"
                            onClick={(e) => { e.stopPropagation(); resolve(n, "Declined"); }}
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {n.resolved && (
                        <span className={"ad-notif-resolved " + n.resolved.toLowerCase()}>
                          {n.resolved === "Approved" ? "✓ Approved" : "✕ Declined"}
                        </span>
                      )}
                      {n.link && (
                        <button
                          type="button"
                          className="ad-notif-btn view"
                          onClick={(e) => { e.stopPropagation(); open(n); }}
                        >
                          View details
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="ad-notif-side">
                    {!n.read && <span className="ad-notif-unread-dot" aria-label="Unread" />}
                    <button
                      type="button"
                      className="ad-notif-dismiss"
                      aria-label={"Dismiss " + n.title}
                      onClick={(e) => { e.stopPropagation(); dismiss(n.id); }}
                    >
                      ×
                    </button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {toastEl}
    </AdminPage>
  );
}

/* ---------- Helpers ---------- */

// Add UI-only fields that the service data doesn't store
function enrichItems(raw) {
  return raw.map((n) => ({
    needsAction: false,
    resolved: "",
    type: guessType(n.title),
    ...n,
  }));
}

function guessType(title = "") {
  const t = title.toLowerCase();
  if (t.includes("booking") || t.includes("order")) return "booking";
  if (t.includes("payment")) return "payment";
  if (t.includes("pickup") || t.includes("released") || t.includes("ready")) return "pickup";
  if (t.includes("warning") || t.includes("rejected") || t.includes("failed") || t.includes("invalid")) return "alert";
  return "system";
}

function typeIcon(type) {
  const map = {
    booking: "📥",
    alert:   "⚠️",
    payment: "💰",
    pickup:  "✅",
    system:  "🛠️",
  };
  return map[type] || "🔔";
}

function fmtRelative(iso) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)  return "Just now";
  if (mins < 60) return mins + "m ago";
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return hrs + "h ago";
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  return days + " days ago";
}
