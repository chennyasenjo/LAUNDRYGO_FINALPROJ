import { createContext, useLayoutEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Sidebar } from "./shared";
import Logo from "./shared/Logo.jsx";
import { Icon as PortalIcon } from "./shared/PortalIcon.jsx";
import DeviceFrame from "./DeviceFrame.jsx";
import CustomerAssistant from "./CustomerAssistant.jsx";
import { logoutCustomer } from "../services/authService.js";
import useNotificationFeed from "../hooks/useNotificationFeed.js";
import LiveUpdateToast from "./LiveUpdateToast.jsx";
import "./CustomerLayout.css";
import "./CustomerMobileFrame.css";

/**
 * CustomerLayout
 * Layout wrapper for customer portal pages.
 * Uses shared Sidebar component with customer-specific nav items.
 */

const NAV_GROUPS = [
  {
    label: "Menu",
    items: [
      { to: "/dashboard", label: "Home", icon: "home" },
      { to: "/orders", label: "Orders", icon: "orders" },
      { to: "/services", label: "Services", icon: "services" },
      { to: "/alerts", label: "Alerts", icon: "bell", badge: true },
      { to: "/profile", label: "Profile", icon: "profile" },
    ],
  },
];

const ALLOWED_CUSTOMER_CHATBOT_ROUTES = [
  "/dashboard",
  "/orders",
  "/services",
  "/alerts",
];

export const CustomerUnreadCountContext = createContext(0);

function CustomerBrandLink({
  className,
  dashboardUser,
  unreadCount = 0,
  onNotifications,
  onProfile,
}) {
  const isDetached = className.includes("brand--detached");
  const name = dashboardUser?.name?.trim() || "";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

  return (
    <div className={className}>
      <Logo
        variant={isDetached ? "light" : "teal"}
        to="/dashboard"
        className="customer-mobile-nav__brand-logo"
      />

      <span className="customer-mobile-nav__brand-copy">
        <small>Fresh Clothes. Easy Tracking.</small>
      </span>

      {isDetached && (
        <span className="customer-mobile-nav__brand-actions">
          <button
            type="button"
            onClick={onNotifications}
            aria-label="Notifications"
          >
            <PortalIcon name="bell" size={20} />
            {unreadCount > 0 && (
              <span className="customer-mobile-nav__brand-unread" />
            )}
          </button>

          <button
            type="button"
            onClick={onProfile}
            aria-label="Open profile"
          >
            {initials}
          </button>
        </span>
      )}
    </div>
  );
}

export default function CustomerLayout({
  children,
  unreadCount,
  dashboardUser,
  mobileFrame = true,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";
  const chatbotVisible = ALLOWED_CUSTOMER_CHATBOT_ROUTES.includes(normalizedPathname);
  const notificationFeed = useNotificationFeed();
  const liveUnreadCount = unreadCount ?? notificationFeed.unreadCount;
  const isDashboard = pathname === "/dashboard";
  const [logoutError, setLogoutError] = useState("");

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = previousRestoration; };
  }, []);

  useLayoutEffect(() => {
    const resetScroll = () => {
      window.scrollTo(0, 0);
      document.querySelector(".customer-portal--mobile-frame > main")?.scrollTo(0, 0);
    };
    resetScroll();
    const frame = window.requestAnimationFrame(resetScroll);
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  const handleLogout = async () => {
    setLogoutError("");

    try {
      await logoutCustomer();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to sign out. Please try again."
      );
    }
  };

  return (
    <CustomerUnreadCountContext.Provider value={liveUnreadCount}>
      <DeviceFrame mode="customer" enabled={mobileFrame}>
            <div
              className={`customer-portal min-h-screen relative${
                mobileFrame ? " customer-portal--mobile-frame md:z-10" : ""
              }`}
            >
              {/* Desktop Sidebar */}
              <Sidebar
                navGroups={NAV_GROUPS}
                unreadCount={liveUnreadCount}
                variant="dark"
                role="Customer Portal"
                iconRenderer={PortalIcon}
              />

              {/* Main Content — offset only by the Tailwind sidebar class, never by both */}
              <main
                className="lg:pl-sidebar min-h-screen"
                style={{ backgroundColor: "#F8FAFA", top: 0, marginTop: 0, paddingTop: 0 }}
              >
                {notificationFeed.error && (
                  <p role="alert" className="mx-6 mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
                    {notificationFeed.error}
                  </p>
                )}
                {children}
              </main>

              {isDashboard && !mobileFrame && (
                <CustomerBrandLink
                  className="customer-mobile-nav__brand customer-mobile-nav__brand--detached"
                  dashboardUser={dashboardUser}
                  unreadCount={liveUnreadCount}
                  onNotifications={() => navigate("/alerts")}
                  onProfile={() => navigate("/profile")}
                />
              )}

              {/* Mobile Bottom Navigation */}
              <nav
                className="customer-mobile-nav lg:hidden fixed bottom-0 left-0 right-0 bg-white z-30"
                style={{
                  borderTop: "1px solid #DCE6E8",
                  boxShadow: "0 -1px 2px rgba(0, 0, 0, 0.04)",
                }}
              >
                {!isDashboard && !mobileFrame && (
                  <CustomerBrandLink className="customer-mobile-nav__brand" />
                )}

                <div
                  className="flex items-center justify-around px-2"
                  style={{ height: "64px" }}
                >
                  {NAV_GROUPS[0].items.map((item) => {
                    const active = pathname === item.to ||
                      (item.to === "/orders" && pathname.startsWith("/orders")) ||
                      (item.to === "/profile" && pathname === "/payment-history");
                    const hasNotifications = item.badge && liveUnreadCount > 0;

                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        aria-current={active ? "page" : undefined}
                        className={`customer-mobile-nav__item relative flex flex-col items-center gap-1 px-3 py-2 transition-colors duration-150${
                          active ? " is-active" : ""
                        }`}
                        style={{
                          color: active ? "#0F5C66" : "#5A6F73",
                        }}
                      >
                        <PortalIcon name={item.icon} size={24} scale={1} />

                        <span style={{ fontSize: "12px", fontWeight: 600 }}>
                          {item.label}
                        </span>

                        {hasNotifications && (
                          <div
                            className="absolute flex items-center justify-center"
                            style={{
                              top: "4px",
                              right: "8px",
                              width: "16px",
                              height: "16px",
                              backgroundColor: "#0F5C66",
                              color: "#FFFFFF",
                              fontSize: "11px",
                              fontWeight: 500,
                            }}
                          >
                            {liveUnreadCount > 9 ? '9+' : liveUnreadCount}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </nav>
              {!mobileFrame && (
                <nav className="customer-signout-nav" aria-label="Account actions">
                  <button type="button" onClick={handleLogout} aria-label="Sign out">
                    <PortalIcon name="logout" size={19} />
                    <span>Sign out</span>
                  </button>
                </nav>
              )}

              {logoutError && (
                <p className="customer-signout-error" role="alert">
                  {logoutError}
                </p>
              )}

              <div className="customer-assistant-mount">
                <CustomerAssistant visible={chatbotVisible} />
              </div>

              <LiveUpdateToast />
            </div>
      </DeviceFrame>
    </CustomerUnreadCountContext.Provider>
  );
}
