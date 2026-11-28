import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { Home, FileText, Clock, Bell, User, LogOut } from "lucide-react";

const NAV_ITEMS = [
  { key: "home", label: "Home", icon: Home, path: "/dashboard" },
  { key: "orders", label: "Orders", icon: FileText, path: "/orders" },
  { key: "services", label: "Services", icon: Clock, path: "/services" },
  { key: "alerts", label: "Notifications", icon: Bell, path: "/alerts" },
  { key: "profile", label: "Profile", icon: User, path: "/profile" },
];

export default function CustomerLayout({ children }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isActive = (itemPath) => {
    if (itemPath === "/orders") return pathname.startsWith("/orders");
    return pathname === itemPath;
  };

  const handleLogout = () => {
    // Clear user data
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    
    // Redirect to login
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F4F7F9]">
      {/* Desktop Sidebar - Fixed 240px left */}
      <aside className="hidden lg:block fixed left-0 top-0 bottom-0 w-60 bg-white border-r border-gray-200 z-30">
        <div className="p-6">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm border border-teal-100">
              <svg width="30" height="30" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="lgLgSidebar" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#4fc7da"/>
                    <stop offset="1" stopColor="#1b8a9f"/>
                  </linearGradient>
                </defs>
                <circle cx="20" cy="20" r="16" stroke="url(#lgLgSidebar)" strokeWidth="2.6"/>
                <circle cx="20" cy="20" r="9"  stroke="url(#lgLgSidebar)" strokeWidth="2.6"/>
                <path d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0" stroke="url(#lgLgSidebar)" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="12" cy="9.5" r="1.2" fill="#1b8a9f"/>
                <circle cx="16" cy="9.5" r="1.2" fill="#1b8a9f"/>
              </svg>
            </div>
            <span className="text-lg font-extrabold text-[#178CA0]">LaundryGo</span>
          </div>

          {/* Navigation */}
          <nav className="relative flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              const Icon = item.icon;
              
              return (
                <button
                  key={item.key}
                  onClick={() => navigate(item.path)}
                  className={`relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    active
                      ? "text-[#178CA0] bg-teal-50"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 2} />
                  <span>{item.label}</span>
                  
                  {active && (
                    <motion.div
                      layoutId="activeSidebarPill"
                      className="absolute inset-0 bg-teal-50 rounded-xl -z-10"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Logout Button - Fixed at bottom */}
          <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-gray-200">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-all duration-200"
            >
              <LogOut className="w-5 h-5" strokeWidth={2} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content - with lg:ml-60 to account for fixed sidebar */}
      <main className="lg:ml-60 pb-20 lg:pb-0">
        {children}
      </main>

      {/* Mobile Bottom Navigation - Hidden on desktop */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-30 shadow-lg">
        <div className="flex items-center justify-around h-16 px-2">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            
            return (
              <button
                key={item.key}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all duration-200 ${
                  active ? "text-[#178CA0]" : "text-gray-500"
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 2} />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
