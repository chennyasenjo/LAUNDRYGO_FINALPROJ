
import { Routes, Route, useNavigate } from "react-router-dom";
import LaundryGo from "./pages/customer/LaundryGo.jsx";
import LoginPage from "./pages/customer/LoginPage.jsx";
import RegisterPage from "./pages/customer/RegisterPage.jsx";
import CustomerDashboard from "./pages/customer/CustomerDashboard.jsx";

function LoginRoute() {
  const navigate = useNavigate();
  // After a good login, go to the dashboard
  return <LoginPage onLogin={() => navigate("/dashboard")} />;
}

import React from 'react';
import StaffLayout from './pages/staff/StaffLayout';


export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LaundryGo />} />
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/dashboard" element={<CustomerDashboard />} />
      <Route path="/register" element={<RegisterPage />} />
    </Routes>
  );
}