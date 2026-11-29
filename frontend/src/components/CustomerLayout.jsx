import { Home, FileText, Clock, Bell, User } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Sidebar } from "./shared";
import { layout } from "../theme/tokens";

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
      { to: "/dashboard", label: "Home", icon: Home },
      { to: "/orders", label: "Orders", icon: FileText },
      { to: "/services", label: "Services", icon: Clock },
      { to: "/alerts", label: "Notifications", icon: Bell, badge: true },
      { to: "/profile", label: "Profile", icon: User },
    ],
  },
];

export default function CustomerLayout({ children, unreadCount = 0 }) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F8FAFA' }}>
      {/* Desktop Sidebar */}
      <Sidebar 
        navGroups={NAV_GROUPS} 
        unreadCount={unreadCount}
        variant="light"
      />

      {/* Main Content */}
      <main 
        className="lg:pl-sidebar min-h-screen"
        style={{ 
          marginLeft: `${layout.sidebarWidth}px`,
        }}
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
            const Icon = item.icon;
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
                <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                <span style={{ fontSize: '10px', fontWeight: 500 }}>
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
