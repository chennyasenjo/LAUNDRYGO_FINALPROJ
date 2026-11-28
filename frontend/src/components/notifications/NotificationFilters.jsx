import { motion } from "framer-motion";

const filters = [
  { id: "All", label: "All" },
  { id: "Unread", label: "Unread", showBadge: true },
  { id: "Bookings", label: "Bookings" },
  { id: "Orders", label: "Orders" },
  { id: "Payments", label: "Payments" },
];

export default function NotificationFilters({
  activeFilter,
  setActiveFilter,
  unreadCount,
}) {
  return (
    <div
      className="flex flex-wrap gap-2"
      role="tablist"
      aria-label="Filter notifications by type"
    >
      {filters.map((filter) => {
        const isActive = activeFilter === filter.id;

        return (
          <motion.button
            key={filter.id}
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.05 * filters.indexOf(filter) }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveFilter(filter.id)}
            role="tab"
            aria-selected={isActive}
            aria-controls="notifications-panel"
            className={`relative px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
              isActive
                ? "bg-teal-500 text-white shadow-sm"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300"
            }`}
          >
            <span className="flex items-center gap-2">
              {filter.label}
              {filter.showBadge && unreadCount > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold tabular-nums ${
                    isActive
                      ? "bg-white text-teal-700"
                      : "bg-teal-100 text-teal-700"
                  }`}
                  aria-label={`${unreadCount} unread notifications`}
                >
                  {unreadCount}
                </span>
              )}
            </span>

            {/* Active Tab Indicator */}
            {isActive && (
              <motion.div
                layoutId="activeTab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600 rounded-full"
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
