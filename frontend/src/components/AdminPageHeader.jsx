import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

export default function AdminPageHeader({ title, subtitle, unreadCount, actions }) {
  return (
    <header className="ad-page-header">
      <div className="ad-page-header__copy">
        <h1 className="ad-page-header__title">{title}</h1>
        {subtitle && <p className="ad-page-header__subtitle">{subtitle}</p>}
      </div>

      <div className="ad-page-header__actions">
        <Link
          to="/admin/notifications"
          className="ad-page-header__alerts"
          aria-label={`${unreadCount} unread alert${unreadCount === 1 ? "" : "s"}`}
        >
          <Bell size={18} aria-hidden="true" />
          <span>{unreadCount} unread alert{unreadCount === 1 ? "" : "s"}</span>
        </Link>
        {actions && <div className="ad-page-header__page-actions">{actions}</div>}
      </div>
    </header>
  );
}
