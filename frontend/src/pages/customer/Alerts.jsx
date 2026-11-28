import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  Scale,
  PackageCheck,
  Wallet,
  RefreshCw,
  Bell,
} from "lucide-react";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import NotificationFilters from "../../components/notifications/NotificationFilters.jsx";
import NotificationGroup from "../../components/notifications/NotificationGroup.jsx";
import EmptyState from "../../components/notifications/EmptyState.jsx";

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
    type: "order",
    title: "Laundry Weighed",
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
    type: "order",
    title: "Laundry Ready for Pickup",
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

export default function Alerts() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [activeFilter, setActiveFilter] = useState("All");

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    let filtered = notifications;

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

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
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
