export const ADMIN_NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
      { to: "/admin/notifications", label: "Notifications", icon: "bell", badge: true },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/admin/orders", label: "Order Queue", icon: "clipboard" },
      { to: "/admin/pickup", label: "Pickup Scan", icon: "pickup" },
      { to: "/admin/payments", label: "Payments", icon: "wallet" },
    ],
  },
  {
    label: "Management",
    items: [
      { to: "/admin/users", label: "Users", icon: "users" },
      { to: "/admin/services", label: "Services & Prices", icon: "services" },
      { to: "/admin/reports", label: "Reports", icon: "report" },
      { to: "/admin/audit-log", label: "Audit Log", icon: "audit" },
    ],
  },
  {
    label: "Configuration",
    items: [
      { to: "/admin/profile", label: "Profile", icon: "profile" },
      { to: "/admin/settings", label: "Shop Settings", icon: "settings" },
    ],
  },
];
