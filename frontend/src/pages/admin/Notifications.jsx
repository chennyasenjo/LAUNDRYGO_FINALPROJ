import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import NotificationTable from "../../components/notifications/NotificationTable.jsx";
import { AdminPage, useToastState } from "./AdminUI";
import useNotificationFeed from "../../hooks/useNotificationFeed.js";
import "../../styles/notifications.css";

function dayGroup(value) {
  const date = new Date(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const notificationDay = new Date(date);
  notificationDay.setHours(0, 0, 0, 0);
  const days = Math.floor((today - notificationDay) / 86400000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : "Earlier";
}

export default function Notifications() {
  const navigate = useNavigate();
  const [toastEl, toast] = useToastState();
  const notificationFeed = useNotificationFeed();
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState("all");

  const notifications = useMemo(() => notificationFeed.notifications.map(item => {
    const title = item.title || "Order update";
    const lowerTitle = title.toLowerCase();
    return {
      id: item.id,
      type: lowerTitle.includes("payment") ? "payment"
        : lowerTitle.includes("ready") || lowerTitle.includes("released") ? "completed" : "order",
      title,
      text: item.message,
      orderId: item.orderCode || "",
      customer: item.customerName || "LaundryGo customer",
      createdAt: item.createdAt,
      isRead: Boolean(item.readAt),
    };
  }), [notificationFeed.notifications]);

  const filtered = useMemo(
    () => notifications.filter(item => filter !== "unread" || !item.isRead),
    [filter, notifications],
  );
  const groups = useMemo(() => {
    const grouped = { Today: [], Yesterday: [], Earlier: [] };
    filtered.forEach(item => grouped[dayGroup(item.createdAt)].push(item));
    return Object.entries(grouped);
  }, [filtered]);

  async function selectNotification(item) {
    setSelectedId(item.id);
    if (!item.isRead) {
      try {
        await notificationFeed.markRead(item.id);
      } catch (error) {
        toast(error.message || "Notification could not be marked as read.", "error");
      }
    }
    if (item.orderId) navigate(`/admin/orders/${encodeURIComponent(item.orderId)}`);
  }

  async function markAllRead() {
    try {
      await notificationFeed.markAllRead();
      toast("All notifications marked as read.");
    } catch (error) {
      toast(error.message || "Notifications could not be marked as read.", "error");
    }
  }

  return (
    <AdminPage
      title="Notifications"
      subtitle={`${notificationFeed.unreadCount} unread · live updates`}
      className="notif-role-page"
    >
      {(notificationFeed.error) && <p className="ad-notice error" role="alert">{notificationFeed.error}</p>}
      {notificationFeed.loading && <p className="ad-notice" role="status">Loading notifications…</p>}
      {notificationFeed.unreadCount > 0 && (
        <div className="notif-customer-actions">
          <button type="button" className="notif-mark-all" onClick={markAllRead}>
            Mark all as read
          </button>
        </div>
      )}
      <div className="notif-role-controls">
        <div className="notif-tabs" role="group" aria-label="Filter notifications">
          {[
            { key: "all", label: "All", count: notifications.length },
            { key: "unread", label: "Unread", count: notificationFeed.unreadCount },
          ].map(tab => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={filter === tab.key}
              className={`notif-tab ${filter === tab.key ? "active" : ""}`}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}<span className="notif-tab-badge">{tab.count}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="notif-layout">
        <div className="notif-list-panel">
          <NotificationTable
            groups={groups}
            selectedId={selectedId}
            onSelect={selectNotification}
            onDoubleClick={selectNotification}
            getSummary={item => item.orderId
              ? `${item.customer} · ${item.text}`
              : item.text}
          />
        </div>
      </div>
      {toastEl}
    </AdminPage>
  );
}
