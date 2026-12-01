import { Sidebar } from "./shared";
import { ADMIN_NAV_GROUPS } from "../pages/admin/adminNavigation.js";
import { logout } from "../services/adminService.js";

/**
 * AdminLayout
 *
 * Layout wrapper for admin/owner portal pages.
 * Uses shared Sidebar component with admin-specific nav items.
 *
 * VISUAL: dark variant — same dark-teal background as the staff sidebar.
 * Icons: string keys resolve to shared Lucide outline icons.
 * Admin navigation is shared with the current Admin portal so legacy screens
 * keep the same destinations and active-route behavior.
 */

export default function AdminLayout({ children, unreadCount = 0 }) {
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F8FAFA' }}>
      {/* Sidebar — dark variant matches the staff portal visual */}
      <Sidebar
        navGroups={ADMIN_NAV_GROUPS}
        role="Admin Portal"
        unreadCount={unreadCount}
        variant="dark"
        bareIcons
        onLogout={() =>
          logout().catch((error) => {
            window.alert(error.message || "Unable to sign out from the server.");
          })
        }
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
