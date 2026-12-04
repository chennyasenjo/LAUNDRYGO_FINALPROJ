import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getAuthenticatedAccount } from "../services/adminService.js";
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
 * The role check is verified by the backend cookie session.
 */
export default function ProtectedRoute({ allow, children }) {
  const location = useLocation();
  const [state, setState] = useState({ ready: false, ok: false, error: "" });

  useEffect(() => {
    let active = true;
    (async () => {
      let ok = false;
      try {
        if (allow === "customer") {
          const c = await getCurrentCustomer();
          ok = Boolean(c);
        } else {
          const account = await getAuthenticatedAccount();
          if (account) {
            if (allow === "staff") ok = account.role === "staff" || account.role === "owner";
            else if (allow === "owner") ok = account.role === "owner";
          }
        }
        if (active) setState({ ready: true, ok, error: "" });
      } catch (error) {
        if (active) setState({
          ready: true,
          ok: false,
          error: error.message || "Unable to verify your session with the server.",
        });
      }
    })();
    return () => { active = false; };
  }, [allow, location.pathname]);

  if (!state.ready) return <p role="status" style={{ padding: 24 }}>Checking your session…</p>;
  if (state.error) return <p role="alert" style={{ padding: 24 }}>{state.error}</p>;
  if (!state.ok) {
    const loginPath = allow === "staff"
      ? "/login?role=staff"
      : allow === "owner"
        ? "/login?role=owner"
        : "/login";
    return (
      <Navigate
        to={loginPath}
        replace
        state={{
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
        }}
      />
    );
  }
  return children;
}
