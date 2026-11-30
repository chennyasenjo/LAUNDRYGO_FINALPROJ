import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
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

// ── Staff pages ──────────────────────────────────────
import StaffLayoutNew from "./pages/staff/StaffLayoutNew.jsx";

// ── Admin / Owner pages ──────────────────────────────
import Dashboard          from "./pages/admin/Dashboard.jsx";
import Queue              from "./pages/admin/Queue.jsx";
import OrderManage        from "./pages/admin/OrderManage.jsx";
import Payments           from "./pages/admin/Payments.jsx";
import AdminNotifications from "./pages/admin/Notifications.jsx";
import AuditLog           from "./pages/admin/AuditLog.jsx";
import UserManagement     from "./pages/admin/UserManagement.jsx";
import ServicesPrices     from "./pages/admin/ServicesPrices.jsx";
import Reports            from "./pages/admin/Reports.jsx";
import ShopSettings       from "./pages/admin/ShopSettings.jsx";
import "./styles/business-ui.css";

const STAFF_SECTIONS = ["dashboard", "orders", "pickup", "customers", "more", "notifications"];

function StaffRoute() {
  const { section } = useParams();
  if (!STAFF_SECTIONS.includes(section)) {
    return <Navigate to="/staff/dashboard" replace />;
  }
  return (
    <ProtectedRoute allow="staff">
      <StaffLayoutNew />
    </ProtectedRoute>
  );
}

function AdminRoute({ children }) {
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

      {/* ── Staff (auth-guarded, role: staff or owner) ── */}
      <Route path="/staff"          element={<Navigate to="/staff/dashboard" replace />} />
      <Route path="/staff/:section" element={<StaffRoute />} />

      {/* ── Admin / Owner (auth-guarded, role: owner only) ── */}
      <Route path="/admin/dashboard"     element={<AdminRoute><Dashboard /></AdminRoute>} />
      <Route path="/admin/orders"        element={<AdminRoute><Queue /></AdminRoute>} />
      <Route path="/admin/orders/:id"    element={<AdminRoute><OrderManage /></AdminRoute>} />
      <Route path="/admin/payments"      element={<AdminRoute><Payments /></AdminRoute>} />
      <Route path="/admin/notifications" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
      <Route path="/admin/audit-log"     element={<AdminRoute><AuditLog /></AdminRoute>} />
      <Route path="/admin/users"         element={<AdminRoute><UserManagement /></AdminRoute>} />
      <Route path="/admin/services"      element={<AdminRoute><ServicesPrices /></AdminRoute>} />
      <Route path="/admin/reports"       element={<AdminRoute><Reports /></AdminRoute>} />
      <Route path="/admin/settings"      element={<AdminRoute><ShopSettings /></AdminRoute>} />

      {/* ── Fallback ── */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <CustomerAssistantHost />
    </>
  );
}
