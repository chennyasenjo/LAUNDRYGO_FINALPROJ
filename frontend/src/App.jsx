import React from "react";
import { Routes, Route, useNavigate } from "react-router-dom";

// Existing pages
import LaundryGo from "./pages/customer/LaundryGo.jsx";
import LoginPage from "./pages/customer/LoginPage.jsx";
import RegisterPage from "./pages/customer/RegisterPage.jsx";
import CustomerDashboard from "./pages/customer/CustomerDashboard.jsx";
import StaffLayout from "./pages/staff/StaffLayout"; // not routed yet

// New pages (booking flow)
import Services from "./pages/customer/Services.jsx";
import CustomerOrders from "./pages/customer/CustomerOrders.jsx";
import MyOrders from "./pages/customer/MyOrders.jsx";
import TrackBooking from "./pages/customer/TrackBooking.jsx";
import Notifications from "./pages/customer/Notifications.jsx";

function LoginRoute() {
  const navigate = useNavigate();
  // After a good login, go to the dashboard
  return <LoginPage onLogin={() => navigate("/dashboard")} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LaundryGo />} />
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<CustomerDashboard />} />

      {/* Booking flow */}
      <Route path="/services" element={<Services />} />
      <Route path="/book" element={<CustomerOrders />} />
      <Route path="/orders" element={<MyOrders />} />
      <Route path="/orders/:id" element={<TrackBooking />} />

      <Route path="/alerts" element={<Notifications />} />
    </Routes>
  );
}
