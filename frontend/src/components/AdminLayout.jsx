import { 
  LayoutDashboard, 
  Bell, 
  ClipboardList, 
  Wallet, 
  Users, 
  Settings,
  FileText,
  ScrollText,
  Package
} from "lucide-react";
import { Sidebar } from "./shared";
import { layout } from "../theme/tokens";

/**
 * AdminLayout
 * 
 * Layout wrapper for admin/owner portal pages.
 * Uses shared Sidebar component with admin-specific nav items.
 */

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/admin/notifications", label: "Notifications", icon: Bell, badge: true },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/admin/orders", label: "Order Queue", icon: ClipboardList },
      { to: "/admin/payments", label: "Payments", icon: Wallet },
    ],
  },
  {
    label: "Management",
    items: [
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/services", label: "Services & Prices", icon: Package },
      { to: "/admin/reports", label: "Reports", icon: FileText },
      { to: "/admin/audit-log", label: "Audit Log", icon: ScrollText },
    ],
  },
  {
    label: "Configuration",
    items: [
      { to: "/admin/settings", label: "Shop Settings", icon: Settings },
    ],
  },
];

export default function AdminLayout({ children, unreadCount = 0 }) {
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F8FAFA' }}>
      {/* Sidebar */}
      <Sidebar 
        navGroups={NAV_GROUPS} 
        role="ADMIN"
        unreadCount={unreadCount}
        variant="light"
      />

      {/* Main Content */}
      <main 
        style={{ 
          marginLeft: `${layout.sidebarWidth}px`,
          minHeight: '100vh',
        }}
      >
        {children}
      </main>
    </div>
  );
}
