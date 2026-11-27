import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import StaffLayout from '../pages/staff/StaffLayout';

export const staffSections = ['dashboard', 'orders', 'pickup', 'customers', 'more', 'notifications'];

function StaffRoute() {
  const { section } = useParams();
  return staffSections.includes(section) ? <StaffLayout /> : <Navigate to="/staff/dashboard" replace />;
}

export default function AppRoutes() {
  return <BrowserRouter>
    <Routes>
      <Route path="/" element={<Navigate to="/staff/dashboard" replace />} />
      <Route path="/staff" element={<Navigate to="/staff/dashboard" replace />} />
      <Route path="/staff/:section" element={<StaffRoute />} />
      <Route path="*" element={<Navigate to="/staff/dashboard" replace />} />
    </Routes>
  </BrowserRouter>;
}
