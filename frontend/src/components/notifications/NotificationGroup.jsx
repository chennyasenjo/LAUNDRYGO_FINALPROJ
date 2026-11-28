import { motion } from "framer-motion";
import NotificationCard from "./NotificationCard.jsx";

export default function NotificationGroup({
  title,
  notifications,
  onNotificationClick,
  onMarkAsRead,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-3"
    >
      {/* Group Heading */}
      <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-1">
        {title}
      </h2>

      {/* Notifications List */}
      <div className="space-y-3" role="list" id="notifications-panel">
        {notifications.map((notification, index) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
            role="listitem"
          >
            <NotificationCard
              notification={notification}
              onClick={onNotificationClick}
              onMarkAsRead={onMarkAsRead}
            />
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
