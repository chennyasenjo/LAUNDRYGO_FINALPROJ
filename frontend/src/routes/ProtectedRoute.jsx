import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getCurrentAccount } from "../services/adminService.js";
import { getCurrentCustomer } from "../services/authService.js";

/**
 * ProtectedRoute — guards routes by role.
 *
 *   <ProtectedRoute allow="staff">   → any admin-side role ("staff" or "owner")
 *   <ProtectedRoute allow="owner">   → owners only
 *   <ProtectedRoute allow="customer">→ logged-in customers only
 *
 * While the session is being checked a small loading note is shown so
 * the redirect does not flash.
 *
 * IMPORTANT: this is a client-side guard only. It keeps the UI honest
 * (a customer cannot wander into /admin/users), but real security must
 * come from the API server once the backend is connected.
 */
export default function ProtectedRoute({ allow, children }) {
  const location = useLocation();
  const [state, setState] = useState({ ready: false, ok: false });

  useEffect(() => {
    let active = true;
    (async () => {
      let ok = false;
      if (allow === "customer") {
        const c = await getCurrentCustomer().catch(() => null);
        ok = Boolean(c);
      } else {
        const acct = await getCurrentAccount().catch(() => null);
        if (acct) {
          if (allow === "staff") ok = acct.role === "staff" || acct.role === "owner";
          else if (allow === "owner") ok = acct.role === "owner";
        }
      }
      if (active) setState({ ready: true, ok });
    })();
    return () => { active = false; };
  }, [allow, location.pathname]);

  if (!state.ready) return <p role="status" style={{ padding: 24 }}>Checking your session…</p>;
  if (!state.ok) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
