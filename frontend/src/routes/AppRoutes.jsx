import React from 'react';
import { Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import StaffLayout from '../pages/staff/StaffLayout';
import LaundryGo from '../pages/customer/LaundryGo.jsx';
import LoginPage from '../pages/customer/LoginPage.jsx';
import RegisterPage from '../pages/customer/RegisterPage.jsx';
import CustomerDashboard from '../pages/customer/CustomerDashboard.jsx';
import Services from '../pages/customer/Services.jsx';
import Booking from '../pages/customer/Booking.jsx';
import MyOrders from '../pages/customer/MyOrders.jsx';
import TrackBooking from '../pages/customer/TrackBooking.jsx';
import Notifications from '../pages/customer/Notifications.jsx';
import Profile from '../pages/customer/Profile.jsx';

export const staffSections = ['dashboard', 'orders', 'pickup', 'customers', 'more', 'notifications'];

function LoginRoute() {
  const navigate = useNavigate();
  return <LoginPage onLogin={() => navigate('/dashboard')} />;
}

function StaffRoute() {
  const { section } = useParams();
  return staffSections.includes(section) ? <StaffLayout /> : <Navigate to="/staff/dashboard" replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/staff/dashboard" replace />} />
      <Route path="/staff" element={<Navigate to="/staff/dashboard" replace />} />
      <Route path="/staff/:section" element={<StaffRoute />} />
      <Route path="/customer" element={<LaundryGo />} />
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<CustomerDashboard />} />
      <Route path="/services" element={<Services />} />
      <Route path="/book" element={<Booking />} />
      <Route path="/booking" element={<Booking />} />
      <Route path="/orders" element={<MyOrders />} />
      <Route path="/orders/:id" element={<TrackBooking />} />
      <Route path="/alerts" element={<Notifications />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="*" element={<Navigate to="/staff/dashboard" replace />} />
    </Routes>
  );
}
