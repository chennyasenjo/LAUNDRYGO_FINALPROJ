import { useLocation } from "react-router-dom";
import { Sidebar } from "./shared";
import { Icon as PortalIcon } from "../pages/admin/AdminUI";

/**
 * CustomerLayout
 * 
 * Layout wrapper for customer portal pages.
 * Uses shared Sidebar component with customer-specific nav items.
 */

const NAV_GROUPS = [
  {
    label: "Menu",
    items: [
      { to: "/dashboard", label: "Home",          icon: "home" },
      { to: "/orders",    label: "Orders",         icon: "orders" },
      { to: "/services",  label: "Services",       icon: "services" },
      { to: "/alerts",    label: "Notifications",  icon: "bell",    badge: true },
      { to: "/profile",   label: "Profile",        icon: "profile" },
    ],
  },
];

export default function CustomerLayout({ children, unreadCount = 0 }) {
  const { pathname } = useLocation();

  return (
    <div className="customer-portal min-h-screen" style={{ backgroundColor: '#F8FAFA' }}>
      {/* Desktop Sidebar */}
      <Sidebar 
        navGroups={NAV_GROUPS} 
        unreadCount={unreadCount}
        variant="dark"
        role="Customer Portal"
      />

      {/* Main Content — offset only by the Tailwind sidebar class, never by both */}
      <main
        className="lg:pl-sidebar min-h-screen"
        style={{ backgroundColor: '#F8FAFA' }}
      >
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav 
        className="lg:hidden fixed bottom-0 left-0 right-0 bg-white z-30"
        style={{ 
          borderTop: '1px solid #DCE6E8',
          boxShadow: '0 -1px 2px rgba(0, 0, 0, 0.04)',
        }}
      >
        <div className="flex items-center justify-around px-2" style={{ height: '64px' }}>
          {NAV_GROUPS[0].items.map((item) => {
            const active = pathname === item.to || (item.to === "/orders" && pathname.startsWith("/orders"));
            const hasNotifications = item.badge && unreadCount > 0;
            
            return (
              <a
                key={item.to}
                href={item.to}
                className="relative flex flex-col items-center gap-1 px-3 py-2 transition-colors duration-150"
                style={{
                  color: active ? '#0F5C66' : '#5A6F73',
                }}
              >
                <PortalIcon name={item.icon} size={24} scale={1} />
                <span style={{ fontSize: '12px', fontWeight: 600 }}>
                  {item.label}
                </span>
                
                {hasNotifications && (
                  <div
                    className="absolute flex items-center justify-center"
                    style={{
                      top: '4px',
                      right: '8px',
                      width: '16px',
                      height: '16px',
                      backgroundColor: '#0F5C66',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 500,
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </div>
                )}
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
