import { Navigate, Route, Routes, useParams } from "react-router-dom";

// ── Shared pages (all roles) ─────────────────────────
import LaundryGo    from "./pages/LaundryGo.jsx";
import LoginPage    from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

// ── Customer pages ───────────────────────────────────
import CustomerDashboard from "./pages/customer/CustomerDashboard.jsx";
import Services          from "./pages/customer/Services.jsx";
import Booking           from "./pages/customer/Booking.jsx";
import MyOrders          from "./pages/customer/MyOrders.jsx";
import TrackBooking      from "./pages/customer/TrackBooking.jsx";
import Notifications     from "./pages/customer/Notifications.jsx";
import Profile           from "./pages/customer/Profile.jsx";

// ── Staff pages ──────────────────────────────────────
import StaffLayout from "./pages/staff/StaffLayout.jsx";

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

const STAFF_SECTIONS = ["dashboard", "orders", "pickup", "customers", "more", "notifications"];

function StaffRoute() {
  const { section } = useParams();
  return STAFF_SECTIONS.includes(section)
    ? <StaffLayout />
    : <Navigate to="/staff/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* ── Shared landing (Customer · Staff · Owner) ── */}
      <Route path="/"         element={<LaundryGo />} />
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* ── Customer ── */}
      <Route path="/dashboard"   element={<CustomerDashboard />} />
      <Route path="/services"    element={<Services />} />
      <Route path="/book"        element={<Booking />} />
      <Route path="/booking"     element={<Booking />} />
      <Route path="/orders"      element={<MyOrders />} />
      <Route path="/orders/:id"  element={<TrackBooking />} />
      <Route path="/alerts"      element={<Notifications />} />
      <Route path="/profile"     element={<Profile />} />

      {/* ── Staff ── */}
      <Route path="/staff"             element={<Navigate to="/staff/dashboard" replace />} />
      <Route path="/staff/:section"    element={<StaffRoute />} />

      {/* ── Admin / Owner ── */}
      <Route path="/admin/dashboard"     element={<Dashboard />} />
      <Route path="/admin/orders"        element={<Queue />} />
      <Route path="/admin/orders/:id"    element={<OrderManage />} />
      <Route path="/admin/payments"      element={<Payments />} />
      <Route path="/admin/notifications" element={<AdminNotifications />} />
      <Route path="/admin/audit-log"     element={<AuditLog />} />
      <Route path="/admin/users"         element={<UserManagement />} />
      <Route path="/admin/services"      element={<ServicesPrices />} />
      <Route path="/admin/reports"       element={<Reports />} />
      <Route path="/admin/settings"      element={<ShopSettings />} />
    </Routes>
  );
}
