import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import { currentAccount } from "./services/adminService.js";
import CustomerAssistant from "./components/CustomerAssistant.jsx";
import "./styles/portal.css";

// ── Shared pages ─────────────────────────────────────
import LandingPage from "./pages/LandingPage.jsx";
import AboutPage    from "./pages/AboutPage.jsx";
import LoginPage    from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

// ── Customer pages ───────────────────────────────────
import DashboardPage from "./pages/customer/DashboardPage.jsx";
import Services          from "./pages/customer/ServicesNew.jsx";
import Booking           from "./pages/customer/Booking.jsx";
import MyOrders          from "./pages/customer/MyOrdersNew.jsx";
import OrderDetailsPage  from "./pages/customer/OrderDetailsPage.jsx";
import Alerts            from "./pages/customer/Alerts.jsx";
import Profile           from "./pages/customer/ProfileNew.jsx";
import PaymentHistoryPage from "./pages/customer/PaymentHistoryPage.jsx";

// ── Staff pages ──────────────────────────────────────
import StaffLayout from "./pages/staff/StaffLayout.jsx";

// ── Admin / Owner pages ──────────────────────────────
import Dashboard          from "./pages/admin/Dashboard.jsx";
import Queue              from "./pages/admin/Queue.jsx";
import PickupVerification from "./pages/admin/PickupVerification.jsx";
import OrderManage        from "./pages/admin/OrderManage.jsx";
import Payments           from "./pages/admin/Payments.jsx";
import AdminNotifications from "./pages/admin/Notifications.jsx";
import AuditLog           from "./pages/admin/AuditLog.jsx";
import UserManagement     from "./pages/admin/UserManagement.jsx";
import ServicesPrices     from "./pages/admin/ServicesPrices.jsx";
import Reports            from "./pages/admin/Reports.jsx";
import ShopSettings       from "./pages/admin/ShopSettings.jsx";
import AdminProfile       from "./pages/admin/AdminProfile.jsx";
import "./styles/business-ui.css";
import "./components/CustomerFigma.css";

function StaffRoute() {
  const account = currentAccount();
  if (!account) return <Navigate to="/login?role=staff" replace />;
  if (!["staff", "owner"].includes(account.role)) return <Navigate to="/login?role=staff" replace />;
  return <StaffLayout />;
}

function AdminRoute({ children }) {
  const account = currentAccount();
  if (account?.role === "staff") return <Navigate to="/staff" replace />;
  return <ProtectedRoute allow="owner">{children}</ProtectedRoute>;
}

function CustomerRoute({ children }) {
  return <ProtectedRoute allow="customer">{children}</ProtectedRoute>;
}

function CustomerAssistantHost() {
  const { pathname } = useLocation();
  const isCustomerPage = pathname === "/dashboard"
    || pathname === "/services"
    || pathname === "/book"
    || pathname === "/booking"
    || pathname === "/orders"
    || pathname.startsWith("/orders/")
    || pathname === "/alerts"
    || pathname === "/profile";

  return isCustomerPage ? <CustomerAssistant /> : null;
}

export default function App() {
  return (
    <>
    <Routes>
      {/* ── Public ── */}
     <Route path="/" element={<LandingPage />} />
      <Route path="/about"    element={<AboutPage />} />
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* ── Customer (auth-guarded) ── */}
      <Route path="/dashboard"  element={<CustomerRoute><DashboardPage /></CustomerRoute>} />
      <Route path="/services"   element={<CustomerRoute><Services /></CustomerRoute>} />
      <Route path="/book"       element={<CustomerRoute><Booking /></CustomerRoute>} />
      <Route path="/booking"    element={<CustomerRoute><Booking /></CustomerRoute>} />
      <Route path="/orders"     element={<CustomerRoute><MyOrders /></CustomerRoute>} />
      <Route path="/orders/:id" element={<CustomerRoute><OrderDetailsPage /></CustomerRoute>} />
      <Route path="/alerts"     element={<CustomerRoute><Alerts /></CustomerRoute>} />
      <Route path="/profile"    element={<CustomerRoute><Profile /></CustomerRoute>} />
      <Route path="/payment-history" element={<CustomerRoute><PaymentHistoryPage /></CustomerRoute>} />

      {/* ── Staff (role-guarded, role: staff or owner) ── */}
      <Route path="/staff" element={<Navigate to="/staff/dashboard" replace />} />
      <Route path="/staff/orders/:id" element={<StaffRoute />} />
      <Route path="/staff/:section" element={<StaffRoute />} />

      {/* ── Admin / Owner (auth-guarded, role: owner only) ── */}
      <Route path="/admin/dashboard"     element={<AdminRoute><Dashboard /></AdminRoute>} />
      <Route path="/admin/orders"        element={<AdminRoute><Queue /></AdminRoute>} />
      <Route path="/admin/orders/:id"    element={<AdminRoute><OrderManage /></AdminRoute>} />
      <Route path="/admin/pickup"        element={<AdminRoute><PickupVerification /></AdminRoute>} />
      <Route path="/admin/payments"      element={<AdminRoute><Payments /></AdminRoute>} />
      <Route path="/admin/notifications" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
      <Route path="/admin/audit-log"     element={<AdminRoute><AuditLog /></AdminRoute>} />
      <Route path="/admin/users"         element={<AdminRoute><UserManagement /></AdminRoute>} />
      <Route path="/admin/services"      element={<AdminRoute><ServicesPrices /></AdminRoute>} />
      <Route path="/admin/reports"       element={<AdminRoute><Reports /></AdminRoute>} />
      <Route path="/admin/profile"       element={<AdminRoute><AdminProfile /></AdminRoute>} />
      <Route path="/admin/settings"      element={<AdminRoute><ShopSettings /></AdminRoute>} />

      {/* ── Fallback ── */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <CustomerAssistantHost />
    </>
  );
}