import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package, DollarSign, PackageCheck, CheckCircle,
  AlertTriangle, Bell, X, Phone, ArrowLeft
} from "lucide-react";
import { AdminPage, ServiceThumb, useToastState } from "./AdminUI";
import { peso } from "../../services/adminService";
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

function getNotificationIcon(type) {
  const iconMap = {
    order: Package,
    payment: DollarSign,
    completed: PackageCheck,
    warning: AlertTriangle,
    system: Bell,
  };
  return iconMap[type] || Bell;
}

function getNotificationColor(type) {
  const colorMap = {
    order: { bg: "#CFF0F7", icon: "#0E7490" },
    payment: { bg: "#FED7AA", icon: "#EA580C" },
    completed: { bg: "#D1FAE5", icon: "#059669" },
    warning: { bg: "#FEF0D0", icon: "#D97706" },
    system: { bg: "#E0F2FE", icon: "#0284C7" },
  };
  return colorMap[type] || colorMap.system;
}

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
    { bg: "#EDE7FE", fg: "#5B21B6" },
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
  const navigate = useNavigate();
  const [toastEl, toast] = useToastState();

  const [notifications, setNotifications] = useState(SAMPLE_NOTIFICATIONS);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 900;

  // Filtered and sorted notifications
  const filtered = useMemo(() => {
    let result = notifications;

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

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const actionCount = notifications.filter((n) => n.needsAction && !n.resolvedAt).length;

  const counts = {
    all: notifications.length,
    unread: unreadCount,
    action: actionCount,
  };

  const selected = notifications.find((n) => n.id === selectedId) || null;

  // Mark as read on select
  useEffect(() => {
    if (selectedId) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === selectedId ? { ...n, isRead: true } : n))
      );
    }
  }, [selectedId]);

  // Auto-select first on desktop
  useEffect(() => {
    if (!isMobile && !selectedId && filtered.length > 0) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, isMobile, selectedId]);

  function handleSelect(id) {
    setSelectedId(id);
    if (isMobile) {
      setMobileDetailOpen(true);
    }
  }

  function handleDismiss(id) {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
    }
    toast("Notification dismissed");
  }

  function handleMarkAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    toast("All notifications marked as read");
  }

  function handleAction(id, action) {
    setNotifications((prev) =>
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
      subtitle={`${unreadCount} unread, ${actionCount} need action`}
      actions={
        unreadCount > 0 && (
          <button
            type="button"
            className="ad-btn ghost small"
            onClick={handleMarkAllRead}
          >
            Mark all as read
          </button>
        )
      }
    >
      {/* Filter tabs */}
      <div className="notif-tabs">
        {[
          { key: "all", label: "All" },
          { key: "unread", label: "Unread" },
          { key: "action", label: "Needs action" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`notif-tab ${filter === tab.key ? "active" : ""}`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
            <span className="notif-tab-badge">{counts[tab.key]}</span>
          </button>
        ))}
      </div>

      {/* Two-panel layout */}
      <div className="notif-layout">
        {/* Left: List */}
        <div className="notif-list-panel">
          {filtered.length === 0 ? (
            <div className="notif-empty">
              <Bell size={32} strokeWidth={1.5} className="notif-empty-icon" />
              <p className="notif-empty-text">No notifications</p>
            </div>
          ) : (
            <>
              {["Today", "Yesterday", "Earlier"].map((group) =>
                grouped[group].length > 0 ? (
                  <div key={group} className="notif-group">
                    <div className="notif-group-label">{group}</div>
                    {grouped[group].map((n) => (
                      <NotificationCard
                        key={n.id}
                        notification={n}
                        isSelected={n.id === selectedId}
                        onSelect={() => handleSelect(n.id)}
                        onDismiss={() => handleDismiss(n.id)}
                      />
                    ))}
                  </div>
                ) : null
              )}
            </>
          )}
        </div>

        {/* Right: Detail */}
        <div
          className={`notif-detail-panel ${
            mobileDetailOpen ? "mobile-open" : ""
          }`}
        >
          {mobileDetailOpen && (
            <button
              type="button"
              className="notif-mobile-back"
              onClick={() => setMobileDetailOpen(false)}
            >
              <ArrowLeft size={20} />
              Back
            </button>
          )}
          {selected ? (
            <NotificationDetail
              notification={selected}
              onAction={handleAction}
              onClose={() => {
                setSelectedId(null);
                setMobileDetailOpen(false);
              }}
            />
          ) : (
            <div className="notif-detail-empty">
              <Bell size={48} strokeWidth={1.5} className="notif-detail-empty-icon" />
              <p>Select a notification to see the order details</p>
            </div>
          )}
        </div>
      </div>

      {toastEl}
    </AdminPage>
  );
}

/* ═══════════════════════════════════════════════════════
   NOTIFICATION CARD
   ═══════════════════════════════════════════════════════ */

function NotificationCard({ notification, isSelected, onSelect, onDismiss }) {
  const [isHovered, setIsHovered] = useState(false);
  const Icon = getNotificationIcon(notification.type);
  const colors = getNotificationColor(notification.type);
  const needsAction = notification.needsAction && !notification.resolvedAt;

  return (
    <button
      type="button"
      className={`notif-card ${isSelected ? "selected" : ""} ${
        needsAction ? "urgent" : ""
      }`}
      onClick={onSelect}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={`${notification.title} for ${notification.customer}`}
    >
      {needsAction && <div className="notif-card-accent" />}

      <div
        className="notif-card-icon"
        style={{ background: colors.bg, color: colors.icon }}
      >
        <Icon size={20} strokeWidth={2} />
      </div>

      <div className="notif-card-body">
        <div className="notif-card-title">
          {!notification.isRead && <span className="notif-unread-dot" />}
          <span style={{ fontWeight: notification.isRead ? 400 : 600 }}>
            {notification.title}
          </span>
        </div>
        <div className="notif-card-subtitle">
          {notification.customer} · #{notification.orderId}
        </div>
      </div>

      <div className="notif-card-time">
        {fmtRelativeTime(notification.createdAt)}
      </div>

      {isHovered && (
        <button
          type="button"
          className="notif-card-dismiss"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          aria-label="Dismiss notification"
        >
          <X size={16} strokeWidth={2} />
        </button>
      )}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════
   NOTIFICATION DETAIL
   ═══════════════════════════════════════════════════════ */

function NotificationDetail({ notification, onAction, onClose }) {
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
  const currentStepIndex = STEPS.findIndex((s) => s === orderData.status) || 0;

  const activity = [
    "Order weighed by Staff, 7h ago",
    "Payment submitted by customer, 1h ago",
  ];

  return (
    <div className="notif-detail">
      {/* Header */}
      <div className="notif-detail-header">
        <div>
          <div className="notif-detail-label">Order</div>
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
            <X size={20} strokeWidth={2} />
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
          <Phone size={18} strokeWidth={2} />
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
            const isComplete = idx < currentStepIndex;
            const isCurrent = idx === currentStepIndex;
            return (
              <div key={step} className="notif-tracker-step">
                <div
                  className={`notif-tracker-dot ${
                    isComplete ? "complete" : isCurrent ? "current" : ""
                  }`}
                >
                  {isComplete && <CheckCircle size={16} strokeWidth={2.5} />}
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
            <button type="button" className="notif-action-btn ghost">
              Dismiss
            </button>
          </div>
        </div>
      ) : resolvedAt ? (
        <div className="notif-detail-resolved">
          <CheckCircle size={18} strokeWidth={2} />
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
