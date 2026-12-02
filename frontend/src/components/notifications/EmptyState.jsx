import { motion } from "framer-motion";
import { Icon as PictureIcon } from "../shared/PortalIcon";

export default function EmptyState({ hasNotifications }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
    >
      {/* Icon */}
      <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-4">
        {hasNotifications ? (
          <PictureIcon name="bell" className="w-10 h-10 text-slate-400" />
        ) : (
          <PictureIcon name="shield-check" className="w-10 h-10 text-teal-500" />
        )}
      </div>

      {/* Message */}
      <h3 className="text-lg font-semibold text-slate-900 mb-2">
        {hasNotifications ? "No matching notifications" : "You're all caught up"}
      </h3>
      <p className="text-sm text-slate-600 max-w-md leading-relaxed">
        {hasNotifications
          ? "Try adjusting your filters to see more notifications."
          : "New updates about your bookings and orders will appear here."}
      </p>
    </motion.div>
  );
}
