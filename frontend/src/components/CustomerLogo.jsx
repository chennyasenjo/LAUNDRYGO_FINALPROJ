import { Link } from "react-router-dom";
import LaundryMark from "./shared/LaundryMark.jsx";

export default function CustomerLogo({ to = "/dashboard", className = "" }) {
  return (
    <Link
      to={to}
      className={`customer-brand-logo inline-flex items-center gap-2 ${className}`}
      aria-label="LaundryGo"
    >
      <LaundryMark size={30} className="customer-brand-logo__mark" />
      <span>LaundryGo</span>
    </Link>
  );
}
