import { useEffect, useMemo, useRef, useState } from "react";
import AnimatedIcon from "../../components/AnimatedIcon";
import NotificationTable from "../../components/notifications/NotificationTable.jsx";
import { AdminPage, ServiceThumb, useToastState } from "./AdminUI";
import { currentAccount, peso } from "../../services/adminService";
import useNotificationFeed from "../../hooks/useNotificationFeed.js";
import "../../styles/notifications.css";

/* ═══════════════════════════════════════════════════════
   SAMPLE DATA STRUCTURE
   ═══════════════════════════════════════════════════════ */

const SAMPLE_NOTIFICATIONS = [
  {
    id: "notif-001",
    type: "payment",
    title: "Payment submitted",
    text: "Payment verification required",
    orderId: "LG-2017",
    customer: "Pedro Santos",
    createdAt: new Date(Date.now() - 3600000).toISOString(), // 1h ago
    isRead: false,
    needsAction: true,
    status: "pending",
    resolvedAt: null,
    resolvedBy: null,
    orderData: {
      weight: "4.5 kg",
      service: "Wash, Dry & Fold",
      total: 135,
      status: "Paid",
      phone: "+63 912 345 6789",
      customerOrderCount: 2,
    }
  },
  {
    id: "notif-002",
    type: "order",
    title: "New order received",
    text: "Booking approval required",
    orderId: "LG-2018",
    customer: "Maria Cruz",
    createdAt: new Date(Date.now() - 7200000).toISOString(), // 2h ago
    isRead: false,
    needsAction: true,
    status: "pending",
    resolvedAt: null,
    resolvedBy: null,
    orderData: {
      weight: "~3 kg",
      service: "Express Laundry",
      total: 90,
      status: "Pending Approval",
      phone: "+63 918 765 4321",
      customerOrderCount: 1,
    }
  },
  {
    id: "notif-003",
    type: "warning",
    title: "Order delayed in processing",
    text: "Order #LG-2015 has been in Drying for 6 hours",
    orderId: "LG-2015",
    customer: "Juan Dela Cruz",
    createdAt: new Date(Date.now() - 21600000).toISOString(), // 6h ago
    isRead: true,
    needsAction: false,
    status: "warning",
    resolvedAt: null,
    resolvedBy: null,
    orderData: {
      weight: "5.2 kg",
      service: "Wash & Dry",
      total: 156,
      status: "Drying",
      phone: "+63 915 123 4567",
      customerOrderCount: 5,
    }
  },
  {
    id: "notif-004",
    type: "completed",
    title: "Order released",
    text: "Order successfully completed",
    orderId: "LG-2016",
    customer: "Anna Reyes",
    createdAt: new Date(Date.now() - 86400000).toISOString(), // 1d ago
    isRead: true,
    needsAction: false,
    status: "completed",
    resolvedAt: new Date(Date.now() - 86000000).toISOString(),
    resolvedBy: "Staff Admin",
    orderData: {
      weight: "6 kg",
      service: "Wash, Dry & Fold",
      total: 180,
      status: "Released",
      phone: "+63 920 987 6543",
      customerOrderCount: 8,
    }
  },
  {
    id: "notif-005",
    type: "payment",
    title: "Payment confirmed",
    text: "Payment verification completed",
    orderId: "LG-2014",
    customer: "Carlos Mendoza",
    createdAt: new Date(Date.now() - 172800000).toISOString(), // 2d ago
    isRead: true,
    needsAction: false,
    status: "resolved",
    resolvedAt: new Date(Date.now() - 172000000).toISOString(),
    resolvedBy: "Admin User",
    orderData: {
      weight: "3.8 kg",
      service: "Express Laundry",
      total: 114,
      status: "Paid",
      phone: "+63 917 234 5678",
      customerOrderCount: 3,
    }
  },
];

/* ═══════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════ */

function fmtRelativeTime(iso) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function getDayGroup(iso) {
  const date = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const notifDate = new Date(date);
  notifDate.setHours(0, 0, 0, 0);
  const diff = (today - notifDate) / 86400000;

  if (diff < 1) return "Today";
  if (diff < 2) return "Yesterday";
  return "Earlier";
}

function initialsOf(name = "") {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function avatarColor(name) {
  const colors = [
    { bg: "#CFF0F7", fg: "#0E4F6B" },
    { bg: "#E2E8F0", fg: "#334155" },
    { bg: "#D1FAE5", fg: "#065F46" },
    { bg: "#FEF0D0", fg: "#92400E" },
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return colors[hash % colors.length];
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════ */

export default function Notifications() {
  const [toastEl, toast] = useToastState();
  const isServerOwner = Boolean(currentAccount()?.serverAuth);
  const notificationFeed = useNotificationFeed(isServerOwner);
  const [localNotifications, setLocalNotifications] = useState(SAMPLE_NOTIFICATIONS);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [detailOpen, setDetailOpen] = useState(false);
  const detailDialogRef = useRef(null);
  const readTimersRef = useRef(new Map());

  const notifications = isServerOwner
    ? notificationFeed.notifications.map(notification => {
      const lowerTitle = notification.title.toLowerCase();
      const status = notification.newStatus || "Order updated";
      const weight = notification.actualWeightKg
        ? `${notification.actualWeightKg} kg`
        : notification.estimatedWeightKg ? `~${notification.estimatedWeightKg} kg` : "—";
      return {
        id: notification.id,
        type: lowerTitle.includes("payment") ? "payment"
          : lowerTitle.includes("ready") || lowerTitle.includes("released") ? "completed" : "order",
        title: notification.title,
        text: notification.message,
        orderId: notification.orderCode || "",
        customer: notification.customerName || "LaundryGo customer",
        createdAt: notification.createdAt,
        isRead: Boolean(notification.readAt),
        needsAction: false,
        status: notification.readAt ? "read" : "unread",
        resolvedAt: notification.readAt,
        resolvedBy: null,
        actorName: notification.actorName || "",
        previousStatus: notification.previousStatus || "",
        newStatus: notification.newStatus || "",
        orderData: {
          weight,
          service: notification.service || "Laundry service",
          total: Number(notification.total || 0),
          status,
          phone: notification.customerPhone || "",
          customerOrderCount: 0,
          paymentStatus: notification.paymentStatus || "unpaid",
        },
      };
    })
    : localNotifications;

  // Filtered and sorted notifications
  const filtered = useMemo(() => {
    let result = [...notifications];

    // Filter by tab
    if (filter === "unread") {
      result = result.filter((n) => !n.isRead);
    } else if (filter === "action") {
      result = result.filter((n) => n.needsAction && !n.resolvedAt);
    }

    // Sort: needs action first, then by time
    return result.sort((a, b) => {
      if (a.needsAction !== b.needsAction) {
        return a.needsAction ? -1 : 1;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [notifications, filter]);

  // Group by day
  const grouped = useMemo(() => {
    const groups = { Today: [], Yesterday: [], Earlier: [] };
    filtered.forEach((n) => {
      const group = getDayGroup(n.createdAt);
      groups[group].push(n);
    });
    return groups;
  }, [filtered]);

  const unreadCount = isServerOwner
    ? notificationFeed.unreadCount
    : notifications.filter((n) => !n.isRead).length;
  const actionCount = notifications.filter((n) => n.needsAction && !n.resolvedAt).length;

  const counts = {
    all: notifications.length,
    unread: unreadCount,
    action: actionCount,
  };

  const selected = notifications.find((n) => n.id === selectedId) || null;

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;
    if (detailOpen && !dialog.open) dialog.showModal();
    else if (!detailOpen && dialog.open) dialog.close();
  }, [detailOpen]);

  useEffect(() => () => {
    readTimersRef.current.forEach(timer => window.clearTimeout(timer));
    readTimersRef.current.clear();
  }, []);

  function markNotificationRead(notification) {
    const timer = readTimersRef.current.get(notification.id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      readTimersRef.current.delete(notification.id);
    }
    if (notification.isRead) return;
    if (isServerOwner) {
      notificationFeed.markRead(notification.id)
        .catch(error => toast(error.message || "Notification could not be marked as read.", "error"));
    } else {
      setLocalNotifications(prev => prev.map(item =>
        item.id === notification.id ? { ...item, isRead: true } : item
      ));
    }
  }

  function handleSelect(notification) {
    setSelectedId(notification.id);
    if (window.matchMedia("(max-width: 900px)").matches) {
      markNotificationRead(notification);
      setDetailOpen(true);
      return;
    }
    if (notification.isRead || readTimersRef.current.has(notification.id)) return;
    const timer = window.setTimeout(() => {
      readTimersRef.current.delete(notification.id);
      markNotificationRead(notification);
    }, 650);
    readTimersRef.current.set(notification.id, timer);
  }

  function handleOpenDetails(notification) {
    markNotificationRead(notification);
    setSelectedId(notification.id);
    setDetailOpen(true);
  }

  function handleDismiss(id) {
    setLocalNotifications((prev) => prev.filter((n) => n.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
      setDetailOpen(false);
    }
    toast("Notification dismissed");
  }

  function handleMarkAllRead() {
    readTimersRef.current.forEach(timer => window.clearTimeout(timer));
    readTimersRef.current.clear();
    if (isServerOwner) {
      notificationFeed.markAllRead()
        .then(() => toast("All notifications marked as read"))
        .catch(error => toast(error.message || "Notifications could not be marked as read.", "error"));
    } else {
      setLocalNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast("All notifications marked as read");
    }
  }

  function handleAction(id, action) {
    setLocalNotifications((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              needsAction: false,
              status: "resolved",
              resolvedAt: new Date().toISOString(),
              resolvedBy: "Admin User",
            }
          : n
      )
    );
    toast(action === "confirm" ? "Payment confirmed" : "Action completed");
  }

  return (
    <AdminPage
      title="Notifications"
      subtitle="Review order updates and items that need attention."
      className="notif-role-page"
    >
      {notificationFeed.error && isServerOwner && <p className="ad-notice warn" role="alert">{notificationFeed.error}</p>}
      <div className="notif-role-controls">
        {unreadCount > 0 && (
          <div className="notif-customer-actions">
            <button type="button" className="notif-mark-all" onClick={handleMarkAllRead}>
              Mark all as read
            </button>
          </div>
        )}
        <div className="notif-tabs" role="tablist" aria-label="Filter notifications">
          {[
            { key: "all", label: "All" },
            { key: "unread", label: "Unread" },
            { key: "action", label: "Needs action" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filter === tab.key}
              className={`notif-tab ${filter === tab.key ? "active" : ""}`}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
              <span className="notif-tab-badge">{counts[tab.key]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="notif-layout">
        <div className="notif-list-panel">
          <NotificationTable
            groups={["Today", "Yesterday", "Earlier"].map(group => [group, grouped[group]])}
            selectedId={selected?.id}
            onSelect={handleSelect}
            onDoubleClick={handleOpenDetails}
            getSummary={item => item.orderId ? `${item.customer} · #${item.orderId}` : item.text}
            onDismiss={isServerOwner ? undefined : item => handleDismiss(item.id)}
          />
        </div>
      </div>

      {selected && (
        <dialog
          ref={detailDialogRef}
          className="notification-detail-dialog"
          aria-modal="true"
          aria-labelledby="notification-detail-dialog-title"
          onClose={() => setDetailOpen(false)}
          onCancel={event => {
            event.preventDefault();
            setDetailOpen(false);
          }}
          onKeyDown={event => {
            if (event.key === "Escape") setDetailOpen(false);
          }}
          onClick={event => {
            if (event.target === detailDialogRef.current) setDetailOpen(false);
          }}
        >
          <NotificationDetail
            notification={selected}
            onAction={handleAction}
            onDismiss={() => handleDismiss(selected.id)}
            onClose={() => setDetailOpen(false)}
          />
        </dialog>
      )}

      {toastEl}
    </AdminPage>
  );
}

/* ═══════════════════════════════════════════════════════
   NOTIFICATION DETAIL
   ═══════════════════════════════════════════════════════ */

function NotificationDetail({ notification, onAction, onDismiss, onClose }) {
  const { customer, orderId, orderData, needsAction, resolvedAt, resolvedBy } =
    notification;
  const { bg, fg } = avatarColor(customer);
  const needsActionResolved = needsAction && !resolvedAt;

  const STEPS = [
    "Received",
    "Weighed",
    "Paid",
    "Washing",
    "Drying",
    "Folding",
    "Ready",
    "Released",
  ];
  const stage = orderData.status === "Ready for Pickup" ? "Ready" : orderData.status;
  const foundStepIndex = STEPS.findIndex((step) => step === stage);
  const currentStepIndex = foundStepIndex < 0 ? 0 : foundStepIndex;
  const isReleased = stage === "Released";
  const activity = notification.previousStatus && notification.newStatus
    ? [`${notification.previousStatus} → ${notification.newStatus} · ${notification.actorName || "LaundryGo staff"}`, notification.text]
    : [notification.text || "Order activity recorded."];

  return (
    <div className="notif-detail">
      {/* Header */}
      <div className="notif-detail-header">
        <div>
          <div className="notif-detail-label" id="notification-detail-dialog-title">Order</div>
          <div className="notif-detail-order-id">#{orderId}</div>
        </div>
        <div className="notif-detail-header-right">
          <span className={`notif-detail-status tone-${notification.type}`}>
            {orderData.status}
          </span>
          <button
            type="button"
            className="notif-detail-close"
            onClick={onClose}
            aria-label="Close"
          >
            <AnimatedIcon name="x" size={20} />
          </button>
        </div>
      </div>

      {/* Customer */}
      <div className="notif-detail-customer">
        <div
          className="notif-detail-avatar"
          style={{ background: bg, color: fg }}
        >
          {initialsOf(customer)}
        </div>
        <div className="notif-detail-customer-info">
          <div className="notif-detail-customer-name">{customer}</div>
          <div className="notif-detail-customer-meta">
            {orderData.customerOrderCount} orders
          </div>
        </div>
        <a
          href={`tel:${orderData.phone}`}
          className="notif-detail-phone-btn"
          aria-label={`Call ${customer}`}
        >
          <AnimatedIcon name="phone" size={18} />
        </a>
      </div>

      {/* Info tiles */}
      <div className="notif-detail-tiles">
        <div className="notif-detail-tile">
          <div className="notif-detail-tile-label">Weight</div>
          <div className="notif-detail-tile-value">{orderData.weight}</div>
        </div>
        <div className="notif-detail-tile">
          <div className="notif-detail-tile-label">Service</div>
          <div className="notif-detail-tile-value">
            <ServiceThumb name={orderData.service} />
            {orderData.service}
          </div>
        </div>
        <div className="notif-detail-tile total">
          <div className="notif-detail-tile-label">Total</div>
          <div className="notif-detail-tile-value">{peso(orderData.total)}</div>
        </div>
      </div>

      {/* Status tracker */}
      <div className="notif-detail-section">
        <div className="notif-detail-section-title">Order progress</div>
        <div className="notif-detail-tracker">
          {STEPS.map((step, idx) => {
            const isComplete = idx < currentStepIndex || (isReleased && idx === currentStepIndex);
            const isCurrent = !isReleased && idx === currentStepIndex;
            return (
              <div key={step} className="notif-tracker-step">
                <div
                  className={`notif-tracker-dot ${
                    isComplete ? "complete" : isCurrent ? "current" : ""
                  }`}
                >
                  {isComplete && <AnimatedIcon name="circle-check" size={16} />}
                </div>
                <div className="notif-tracker-label">{step}</div>
                {idx < STEPS.length - 1 && (
                  <div
                    className={`notif-tracker-line ${
                      isComplete ? "complete" : ""
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Activity */}
      <div className="notif-detail-section">
        <div className="notif-detail-section-title">Activity</div>
        <div className="notif-detail-activity">
          {activity.map((act, idx) => (
            <div key={idx} className="notif-activity-row">
              <span className="notif-activity-dot" />
              <span className="notif-activity-text">{act}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Actions or Resolution */}
      {needsActionResolved ? (
        <div className="notif-detail-section">
          {needsAction && notification.type === "payment" && (
            <div className="notif-detail-chip">Needs action</div>
          )}
          <div className="notif-detail-actions">
            <button
              type="button"
              className={`notif-action-btn primary ${
                notification.type === "payment" ? "orange" : ""
              }`}
              onClick={() => onAction(notification.id, "confirm")}
            >
              {notification.type === "payment"
                ? "Confirm payment"
                : "Accept order"}
            </button>
            <button type="button" className="notif-action-btn secondary">
              Open full order
            </button>
            <button type="button" className="notif-action-btn ghost" onClick={onDismiss}>
              Dismiss
            </button>
          </div>
        </div>
      ) : resolvedAt ? (
        <div className="notif-detail-resolved">
          <AnimatedIcon name="circle-check" size={18} />
          <div>
            <div className="notif-resolved-title">
              {notification.type === "payment"
                ? "Payment confirmed"
                : "Action completed"}
            </div>
            <div className="notif-resolved-meta">
              By {resolvedBy} · {fmtRelativeTime(resolvedAt)} ago
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
