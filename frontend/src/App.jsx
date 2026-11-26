
import { Routes, Route, useNavigate } from "react-router-dom";
import LaundryGo from "./pages/LaundryGo.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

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
      <Route path="/dashboard" element={<div>Dashboard coming soon</div>} />
      <Route path="/register" element={<RegisterPage />} />
    </Routes>
  );
}




