import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, PackageCheck, RefreshCw, Scale, Wallet } from "lucide-react";
import { Icon as PictureIcon } from "../shared/PortalIcon";
import AnimatedIcon from "../AnimatedIcon.jsx";

// Icon and color mapping for each notification type
const typeConfig = {
  booking: {
    icon: CalendarCheck,
    bgColor: "bg-teal-50",
    iconColor: "text-teal-600",
    accentColor: "border-teal-500",
  },
  order: {
    icon: RefreshCw,
    bgColor: "bg-blue-50",
    iconColor: "text-blue-600",
    accentColor: "border-blue-500",
  },
  payment: {
    icon: Wallet,
    bgColor: "bg-emerald-50",
    iconColor: "text-emerald-600",
    accentColor: "border-emerald-500",
  },
  ready: {
    icon: PackageCheck,
    bgColor: "bg-green-50",
    iconColor: "text-green-600",
    accentColor: "border-green-500",
  },
  weighed: {
    icon: Scale,
    bgColor: "bg-blue-50",
    iconColor: "text-blue-600",
    accentColor: "border-blue-500",
  },
};

// Format relative time
const formatRelativeTime = (date) => {
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  if (days < 7) return `${days} day${days !== 1 ? "s" : ""} ago`;
  
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

// Format full timestamp for hover
const formatFullTime = (date) => {
  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

// Highlight order IDs and amounts in message
const highlightContent = (text) => {
  // Match order IDs like #LG-1001 or #LAU-2026-0158
  const orderIdRegex = /#[A-Z0-9-]+/g;
  // Match amounts like ₱180
  const amountRegex = /₱[\d,]+/g;

  let result = text;
  const matches = [];

  // Find all order IDs
  let match;
  while ((match = orderIdRegex.exec(text)) !== null) {
    matches.push({ text: match[0], index: match.index, type: "order" });
  }

  // Find all amounts
  orderIdRegex.lastIndex = 0;
  while ((match = amountRegex.exec(text)) !== null) {
    matches.push({ text: match[0], index: match.index, type: "amount" });
  }

  // Sort by index (descending) to replace from end to start
  matches.sort((a, b) => b.index - a.index);

  // Replace matches with styled spans
  matches.forEach((item) => {
    const before = result.substring(0, item.index);
    const after = result.substring(item.index + item.text.length);
    const styled =
      item.type === "order"
        ? `<span class="font-semibold text-teal-700">${item.text}</span>`
        : `<span class="font-semibold text-slate-900">${item.text}</span>`;
    result = before + styled + after;
  });

  return result;
};

export default function NotificationCard({
  notification,
  onClick,
  onMarkAsRead,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const config = typeConfig[notification.type] || typeConfig.order;
  const Icon = config.icon;

  const handleCardClick = () => {
    onClick(notification);
  };

  const handleMarkAsRead = (e) => {
    e.stopPropagation();
    onMarkAsRead(notification.id);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      onClick={handleCardClick}
      className={`relative rounded-xl transition-all duration-200 cursor-pointer group ${
        notification.isRead
          ? "bg-slate-50/50 border border-slate-200/80"
          : `bg-white border-l-4 ${config.accentColor} border-y border-r border-slate-200 shadow-sm`
      } hover:shadow-md hover:-translate-y-0.5`}
    >
      <div className="p-3 md:p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <AnimatedIcon
            icon={Icon}
            variant="default"
            size="w-4.5 h-4.5"
            containerClass={`w-9 h-9 rounded-lg ${config.bgColor} ${config.iconColor}`}
            strokeWidth={2}
          />

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Title and Timestamp Row */}
            <div className="flex items-start justify-between gap-3 mb-1">
              <h3
                className={`text-sm font-semibold tracking-normal leading-tight ${
                  notification.isRead ? "text-slate-700" : "text-slate-900"
                }`}
              >
                {notification.title}
              </h3>
              <time
                dateTime={notification.createdAt.toISOString()}
                title={formatFullTime(notification.createdAt)}
                className="text-[11px] text-slate-500 flex-shrink-0 whitespace-nowrap"
              >
                {formatRelativeTime(notification.createdAt)}
              </time>
            </div>

            {/* Message */}
            <p
              className="text-xs text-slate-600 leading-relaxed mb-2.5"
              dangerouslySetInnerHTML={{
                __html: highlightContent(notification.message),
              }}
            />

            {/* Action Button */}
            <div className="flex items-center justify-between gap-3">
              {notification.actionLabel && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCardClick();
                  }}
                  className="inline-flex items-center px-2.5 py-1 text-[11px] font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
                  aria-label={`${notification.actionLabel} for ${notification.orderId || "notification"}`}
                >
                  {notification.actionLabel}
                </button>
              )}

              {/* Mark as Read Button (shows on hover for unread) */}
              <AnimatePresence>
                {!notification.isRead && isHovered && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.15 }}
                    onClick={handleMarkAsRead}
                    className="ml-auto inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 rounded"
                    aria-label="Mark as read"
                  >
                    <PictureIcon name="shield-check" className="w-3 h-3" />
                    <span className="hidden sm:inline">Mark as read</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Unread Dot */}
          <AnimatePresence>
            {!notification.isRead && (
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{ duration: 0.2 }}
                className="w-2 h-2 rounded-full bg-teal-500 flex-shrink-0 mt-1"
                aria-label="Unread"
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  );
}
