import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import "../../styles/notifications.css";

// Sample notification data with proper structure
const initialNotifications = [
  {
    id: 1,
    type: "booking",
    title: "Booking Submitted",
    message: "Your booking #LG-1001 has been submitted and is awaiting owner approval.",
    createdAt: new Date(Date.now() - 2 * 60 * 1000), // 2 minutes ago
    isRead: false,
    actionLabel: "View booking",
    actionLink: "/orders/LG-1001",
    orderId: "#LG-1001",
  },
  {
    id: 2,
    type: "weighed",
    title: "Your laundry has been weighed.",
    message: "Your estimated weight was 6 kg. Our staff measured your laundry at 6.5 kg. Updated total: ₱325.",
    createdAt: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
    isRead: false,
    actionLabel: "View order",
    actionLink: "/orders/LAU-2026-0158",
    orderId: "#LAU-2026-0158",
    amount: "₱325",
  },
  {
    id: 3,
    type: "ready",
    title: "Laundry Ready",
    message: "Your order #LAU-2026-0158 is ready for pickup at our store.",
    createdAt: new Date(Date.now() - 25 * 60 * 1000), // 25 minutes ago
    isRead: false,
    actionLabel: "View order",
    actionLink: "/orders/LAU-2026-0158",
    orderId: "#LAU-2026-0158",
  },
  {
    id: 4,
    type: "payment",
    title: "Payment Recorded",
    message: "Your payment of ₱200 has been recorded for order #LAU-2026-0158.",
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
    isRead: true,
    actionLabel: "View receipt",
    actionLink: "/payment/LAU-2026-0158",
    orderId: "#LAU-2026-0158",
    amount: "₱200",
  },
  {
    id: 5,
    type: "order",
    title: "Order Status Updated",
    message: "Your laundry is currently being dried.",
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
    isRead: true,
    actionLabel: "View order",
    actionLink: "/orders/LG-2001",
    orderId: "#LG-2001",
  },
  {
    id: 6,
    type: "payment",
    title: "Payment Reminder",
    message: "Order #LG-2001 has a remaining balance of ₱180. Please pay upon pickup.",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    isRead: true,
    actionLabel: "View order",
    actionLink: "/orders/LG-2001",
    orderId: "#LG-2001",
    amount: "₱180",
  },
  {
    id: 7,
    type: "booking",
    title: "Booking Approved",
    message: "Your booking #LG-1002 has been approved. We will contact you for pickup scheduling.",
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days ago
    isRead: true,
    actionLabel: "View booking",
    actionLink: "/orders/LG-1002",
    orderId: "#LG-1002",
  },
];

// Group notifications by time period
const groupNotificationsByDate = (notifications) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const groups = {
    new: [],
    today: [],
    earlierThisWeek: [],
    older: [],
  };

  notifications.forEach((notification) => {
    const notifDate = new Date(notification.createdAt);
    const timeDiff = now - notifDate;
    const hoursDiff = timeDiff / (1000 * 60 * 60);

    if (hoursDiff < 1) {
      groups.new.push(notification);
    } else if (notifDate >= today) {
      groups.today.push(notification);
    } else if (notifDate >= weekAgo) {
      groups.earlierThisWeek.push(notification);
    } else {
      groups.older.push(notification);
    }
  });

  return groups;
};

function needsCustomerAction(notification) {
  const title = notification.title.toLowerCase();
  return title.includes("payment reminder") || title.includes("ready for pickup") || title.includes("laundry ready");
}

function NotificationIcon({ type, size = 19 }) {
  if (type === "booking") return <PictureIcon name="bell" size={size} />;
  if (type === "payment") return <PictureIcon name="circle-check" size={size} />;
  if (type === "ready") return <PictureIcon name="package" size={size} />;
  if (type === "weighed") return <PictureIcon name="scale" size={size} />;
  if (type === "order") return <PictureIcon name="refresh" size={size} />;
  return <PictureIcon name="bell" size={size} />;
}

function notificationTone(type) {
  return {
    booking: { bg: "#FEF3C7", color: "#B7791F" },
    order: { bg: "#CFF0F7", color: "#0E7490" },
    payment: { bg: "#E7F7EE", color: "#159447" },
    ready: { bg: "#E6F3FF", color: "#1687C9" },
    weighed: { bg: "#CFF0F7", color: "#0E7490" },
  }[type] || { bg: "#E0F2FE", color: "#0284C7" };
}

function relativeTime(value) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function notificationListTime(value) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  if (minutes < 1440) return "Today";
  const days = Math.floor(minutes / 1440);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

export default function Alerts() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const unreadCount = notifications.filter(notification => !notification.isRead).length;
  const actionCount = notifications.filter(needsCustomerAction).length;

  const filteredNotifications = useMemo(() => {
    return notifications.filter(notification => {
      if (activeFilter === "unread") return !notification.isRead;
      if (activeFilter === "action") return needsCustomerAction(notification);
      return true;
    }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [notifications, activeFilter]);

  const groupedNotifications = useMemo(
    () => groupNotificationsByDate(filteredNotifications),
    [filteredNotifications]
  );

  const selected = filteredNotifications.find(notification => notification.id === selectedId)
    || filteredNotifications[0]
    || null;

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleNotificationClick = (notification) => {
    setSelectedId(notification.id);
    if (!notification.isRead) {
      markAsRead(notification.id);
    }
    if (
      window.matchMedia("(max-width: 900px)").matches
      || document.querySelector(".customer-portal--mobile-frame")
    ) {
      setMobileDetailOpen(true);
    }
  };

  return (
    <CustomerLayout unreadCount={unreadCount}>
      <>
        <CustomerPageHeader
          title="Notifications"
          subtitle={`${unreadCount} unread`}
          unreadCount={unreadCount}
          showBookNow={false}
        />
      <section className="notif-customer-page">
        {unreadCount > 0 && (
          <div className="notif-customer-actions">
            <button type="button" className="notif-mark-all" onClick={markAllAsRead}>
              Mark all as read
            </button>
          </div>
        )}

        <div className="notif-tabs" role="group" aria-label="Filter notifications">
          {[
            { key: "all", label: "All", count: notifications.length },
            { key: "unread", label: "Unread", count: unreadCount },
            { key: "action", label: "Needs action", count: actionCount },
          ].map(tab => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={activeFilter === tab.key}
              className={`notif-tab${activeFilter === tab.key ? " active" : ""}`}
              onClick={() => setActiveFilter(tab.key)}
            >
              {tab.label}<span className="notif-tab-badge">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="notif-layout">
          <div className="notif-list-panel">
            {filteredNotifications.length === 0 ? (
              <div className="notif-empty">
                <PictureIcon name="bell" size={30} className="notif-empty-icon" />
                <p className="notif-empty-text">No notifications</p>
              </div>
            ) : (
              <>
              <div className="notif-mobile-list" role="list" aria-label="Notifications">
                {filteredNotifications.map((notification) => {
                  const tone = notificationTone(notification.type);
                  const needsAction = needsCustomerAction(notification);
                  const showInlineAction = notification.type === "booking" || notification.type === "weighed";
                  return (
                    <article
                      className={`notif-mobile-card${notification.isRead ? "" : " is-unread"}`}
                      key={notification.id}
                      role="listitem"
                    >
                      <button
                        type="button"
                        className="notif-mobile-card-select"
                        aria-pressed={selected?.id === notification.id}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <span className="notif-mobile-card-icon" style={{ background: tone.bg, color: tone.color }}>
                          <NotificationIcon type={notification.type} />
                        </span>
                        <span className="notif-mobile-card-body">
                          <span className="notif-mobile-card-heading">
                            <strong>{notification.title}</strong>
                            <time dateTime={notification.createdAt.toISOString()}>
                              {notificationListTime(notification.createdAt)}
                            </time>
                          </span>
                          <span className="notif-mobile-card-message">{notification.message}</span>
                        </span>
                        {!notification.isRead && <span className="notif-mobile-unread-dot" aria-label="Unread" />}
                      </button>
                      {needsAction && <span className="notif-mobile-needs-action">Needs action</span>}
                      {showInlineAction && notification.actionLink && (
                        <button
                          type="button"
                          className="notif-mobile-card-action"
                          onClick={() => {
                            if (!notification.isRead) markAsRead(notification.id);
                            navigate(notification.actionLink);
                          }}
                        >
                          {notification.actionLabel || "Open order"}
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
              <div className="ptbl-wrap notif-table-wrap" role="region" aria-label="Notifications list" tabIndex={0}>
                <table className="ptbl-table notif-table">
                  <thead>
                    <tr>
                      <th scope="col">Notification</th>
                      <th scope="col">Order</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="text-right">Time</th>
                    </tr>
                  </thead>
                  {[
                    ["New", groupedNotifications.new],
                    ["Today", groupedNotifications.today],
                    ["Earlier this week", groupedNotifications.earlierThisWeek],
                    ["Older", groupedNotifications.older],
                  ].map(([group, groupItems]) => groupItems.length > 0 && (
                    <tbody key={group}>
                      <tr className="notif-table-group">
                        <th scope="rowgroup" colSpan="4">{group}</th>
                      </tr>
                      {groupItems.map(notification => {
                        const tone = notificationTone(notification.type);
                        const isSelected = selected?.id === notification.id;
                        const needsAction = needsCustomerAction(notification);
                        return (
                          <tr
                            key={notification.id}
                            className={`notif-table-row${isSelected ? " selected" : ""}${needsAction ? " urgent" : ""}`}
                          >
                            <td>
                              <button
                                type="button"
                                className="notif-row-select"
                                onClick={() => handleNotificationClick(notification)}
                                aria-pressed={isSelected}
                              >
                                <span className="notif-card-icon" style={{ background: tone.bg, color: tone.color }}>
                                  <NotificationIcon type={notification.type} />
                                </span>
                                <span className="notif-row-body">
                                  <span className="notif-card-title">
                                    {!notification.isRead && <span className="notif-unread-dot" />}
                                    <span className={notification.isRead ? "" : "is-unread"}>{notification.title}</span>
                                  </span>
                                  <span className="notif-card-subtitle">{notification.message}</span>
                                  <span className="notif-mobile-meta">
                                    <span>{notification.orderId || "No linked order"}</span>
                                    <span>{notification.isRead ? "Read" : "Unread"}</span>
                                    {needsAction && <span>Needs action</span>}
                                    <span>{relativeTime(notification.createdAt)}</span>
                                  </span>
                                </span>
                              </button>
                            </td>
                            <td className="notif-order-cell">{notification.orderId || "—"}</td>
                            <td>
                              <span className={`notif-row-status ${notification.isRead ? "read" : "unread"}`}>
                                {notification.isRead ? "Read" : "Unread"}
                              </span>
                              {needsAction && <span className="notif-row-action">Needs action</span>}
                            </td>
                            <td className="text-right">
                              <time className="notif-table-time" dateTime={notification.createdAt.toISOString()}>
                                {relativeTime(notification.createdAt)}
                              </time>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  ))}
                </table>
              </div>
              </>
            )}
          </div>

          <div className={`notif-detail-panel${mobileDetailOpen ? " mobile-open" : ""}`}>
            {mobileDetailOpen && (
              <button type="button" className="notif-mobile-back" onClick={() => setMobileDetailOpen(false)}>
                <PictureIcon name="arrow-left" size={16} /> Back to notifications
              </button>
            )}
            {selected ? (
              <CustomerNotificationDetail
                notification={selected}
                onMarkRead={() => markAsRead(selected.id)}
                onOpen={() => {
                  if (selected.actionLink) navigate(selected.actionLink);
                }}
                onClose={() => { setSelectedId(null); setMobileDetailOpen(false); }}
              />
            ) : (
              <div className="notif-detail-empty">
                <PictureIcon name="bell" size={42} className="notif-detail-empty-icon" />
                <p>Select a notification to see its details</p>
              </div>
            )}
          </div>
        </div>
      </section>
      </>
    </CustomerLayout>
  );
}

function CustomerNotificationDetail({ notification, onMarkRead, onOpen, onClose }) {
  const tone = notificationTone(notification.type);
  const typeLabel = notification.type.charAt(0).toUpperCase() + notification.type.slice(1);
  const statusTone = notification.type === "booking" || notification.type === "weighed"
    ? "order"
    : notification.type === "ready" ? "completed" : notification.type;

  return (
    <article className="notif-detail">
      <header className="notif-detail-header">
        <div>
          <div className="notif-detail-label">{notification.orderId ? "Order" : "Notification"}</div>
          <div className="notif-detail-order-id">{notification.orderId || notification.title}</div>
        </div>
        <div className="notif-detail-header-right">
          <span className={`notif-detail-status tone-${statusTone}`}>
            {notification.isRead ? "Read" : "Unread"}
          </span>
          <button type="button" className="notif-detail-close" aria-label="Close details" onClick={onClose}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
      </header>

      <div className="notif-detail-customer">
        <div className="notif-detail-avatar" style={{ background: tone.bg, color: tone.color }}>
          <NotificationIcon type={notification.type} />
        </div>
        <div className="notif-detail-customer-info">
          <div className="notif-detail-customer-name">{notification.title}</div>
          <div className="notif-detail-customer-meta">LaundryGo update · {relativeTime(notification.createdAt)} ago</div>
        </div>
      </div>

      <div className="notif-detail-tiles">
        <div className="notif-detail-tile">
          <div className="notif-detail-tile-label">Update</div>
          <div className="notif-detail-tile-value">{typeLabel}</div>
        </div>
        <div className="notif-detail-tile">
          <div className="notif-detail-tile-label">Order</div>
          <div className="notif-detail-tile-value">{notification.orderId || "—"}</div>
        </div>
        <div className="notif-detail-tile total">
          <div className="notif-detail-tile-label">Amount</div>
          <div className="notif-detail-tile-value">{notification.amount || "—"}</div>
        </div>
      </div>

      <section className="notif-detail-section">
        <h2 className="notif-detail-section-title">Activity</h2>
        <div className="notif-detail-activity">
          <div className="notif-activity-row">
            <span className="notif-activity-dot" />
            <span className="notif-activity-text">{notification.message}</span>
          </div>
          <div className="notif-activity-row">
            <span className="notif-activity-dot" />
            <span className="notif-activity-text">
              {notification.createdAt.toLocaleString()}
            </span>
          </div>
        </div>
      </section>

      {needsCustomerAction(notification) && <div className="notif-detail-chip">Needs action</div>}
      <div className="notif-detail-actions">
        {notification.actionLink && (
          <button type="button" className="notif-action-btn secondary" onClick={onOpen}>
            {notification.actionLabel || "Open order"}
          </button>
        )}
        {!notification.isRead && (
          <button type="button" className="notif-action-btn primary" onClick={onMarkRead}>
            Mark as read
          </button>
        )}
      </div>
    </article>
  );
}
