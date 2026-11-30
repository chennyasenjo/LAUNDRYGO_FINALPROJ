import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import NotificationFilters from "../../components/notifications/NotificationFilters.jsx";
import NotificationGroup from "../../components/notifications/NotificationGroup.jsx";
import EmptyState from "../../components/notifications/EmptyState.jsx";
import { getMyNotifications, markStaffNotificationRead, markAllStaffNotificationsRead } from "../../services/staffService.js";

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

export default function Alerts() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  useEffect(() => {
    let active = true;
    getMyNotifications()
      .then((items) => { if (active) setNotifications(items); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    let filtered;

    switch (activeFilter) {
      case "Unread":
        filtered = notifications.filter((n) => !n.isRead);
        break;
      case "Bookings":
        filtered = notifications.filter((n) => n.type === "booking");
        break;
      case "Orders":
        filtered = notifications.filter((n) => n.type === "order");
        break;
      case "Payments":
        filtered = notifications.filter((n) => n.type === "payment");
        break;
      default:
        filtered = notifications;
    }

    return filtered;
  }, [notifications, activeFilter]);

  const groupedNotifications = useMemo(
    () => groupNotificationsByDate(filteredNotifications),
    [filteredNotifications]
  );

  const markAsRead = async (id) => {
    try {
      await markStaffNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch (requestError) { setError(requestError.message); }
  };

  const markAllAsRead = async () => {
    try {
      await markAllStaffNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (requestError) { setError(requestError.message); }
  };

  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      markAsRead(notification.id);
    }
    if (notification.actionLink) {
      navigate(notification.actionLink);
    }
  };

  return (
    <CustomerLayout>
      {/* Header */}
      <header className="bg-gradient-to-br from-[#1E9FB4] to-[#178CA0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 md:py-2.5">
          <div className="flex items-center justify-between gap-4">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <h1 className="text-base md:text-lg font-bold text-white tracking-normal leading-tight">
                Notifications
              </h1>
              <p className="text-[11px] text-white/85">
                {unreadCount > 0
                  ? `You have ${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}`
                  : "You're all caught up"}
              </p>
            </motion.div>

            {unreadCount > 0 && (
              <motion.button
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={markAllAsRead}
                className="px-3 py-1.5 bg-white/95 text-teal-700 font-semibold text-[11px] rounded-lg hover:bg-white transition-colors shadow-lg whitespace-nowrap"
                aria-label="Mark all notifications as read"
              >
                Mark all as read
              </motion.button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {loading && <p role="status" className="mb-4 text-sm text-slate-600">Loading notifications…</p>}
        {/* Filter Tabs */}
        <NotificationFilters
          activeFilter={activeFilter}
          setActiveFilter={setActiveFilter}
          unreadCount={unreadCount}
        />

        {/* Notifications */}
        <div className="mt-6">
          {filteredNotifications.length === 0 ? (
            <EmptyState hasNotifications={notifications.length > 0} />
          ) : (
            <div className="space-y-8">
              <AnimatePresence mode="wait">
                {groupedNotifications.new.length > 0 && (
                  <NotificationGroup
                    key="new"
                    title="New"
                    notifications={groupedNotifications.new}
                    onNotificationClick={handleNotificationClick}
                    onMarkAsRead={markAsRead}
                  />
                )}

                {groupedNotifications.today.length > 0 && (
                  <NotificationGroup
                    key="today"
                    title="Today"
                    notifications={groupedNotifications.today}
                    onNotificationClick={handleNotificationClick}
                    onMarkAsRead={markAsRead}
                  />
                )}

                {groupedNotifications.earlierThisWeek.length > 0 && (
                  <NotificationGroup
                    key="earlier"
                    title="Earlier this week"
                    notifications={groupedNotifications.earlierThisWeek}
                    onNotificationClick={handleNotificationClick}
                    onMarkAsRead={markAsRead}
                  />
                )}

                {groupedNotifications.older.length > 0 && (
                  <NotificationGroup
                    key="older"
                    title="Older"
                    notifications={groupedNotifications.older}
                    onNotificationClick={handleNotificationClick}
                    onMarkAsRead={markAsRead}
                  />
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </main>
    </CustomerLayout>
  );
}
