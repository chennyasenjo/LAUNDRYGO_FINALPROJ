import { Sidebar } from "./shared";
import { layout } from "../theme/tokens";

/**
 * AdminLayout
 *
 * Layout wrapper for admin/owner portal pages.
 * Uses shared Sidebar component with admin-specific nav items.
 *
 * VISUAL: dark variant — same dark-teal background as the staff sidebar.
 * Icons:  string keys → resolved to public/images/icon/*.png by PortalIcon.
 * No routes, nav items, links, badges, handlers, or logic changed.
 */

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/admin/dashboard",      label: "Dashboard",       icon: "dashboard" },
      { to: "/admin/notifications",  label: "Notifications",   icon: "bell",      badge: true },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/admin/orders",    label: "Order Queue",  icon: "orders"   },
      { to: "/admin/payments",  label: "Payments",     icon: "payments" },
    ],
  },
  {
    label: "Management",
    items: [
      { to: "/admin/users",     label: "Users",           icon: "users"    },
      { to: "/admin/services",  label: "Services & Prices", icon: "services" },
      { to: "/admin/reports",   label: "Reports",          icon: "reports"  },
      { to: "/admin/audit-log", label: "Audit Log",        icon: "audit"    },
    ],
  },
  {
    label: "Configuration",
    items: [
      { to: "/admin/settings", label: "Shop Settings", icon: "settings" },
    ],
  },
];

export default function AdminLayout({ children, unreadCount = 0 }) {
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F8FAFA' }}>
      {/* Sidebar — dark variant matches the staff portal visual */}
      <Sidebar
        navGroups={NAV_GROUPS}
        role="Admin Portal"
        unreadCount={unreadCount}
        variant="dark"
      />

      {/* Main Content */}
      <main
        className="lg:pl-sidebar"
        style={{
          minHeight: '100vh',
        }}
      >
        {children}
      </main>
    </div>
  );
}
