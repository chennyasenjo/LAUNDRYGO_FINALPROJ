import { Bell } from "lucide-react";
import { Link } from "react-router-dom";
import ProfileAvatar from "./profile/ProfileAvatar.jsx";

export default function AdminPageHeader({
  title,
  subtitle,
  unreadCount,
  actions,
  profileName = "Owner",
  profilePhoto = null,
  showProfile = false,
  showNotifications = true,
}) {
  return (
    <header className="ad-page-header">
      <div className="ad-page-header__copy">
        <h1 className="ad-page-header__title">{title}</h1>
        {subtitle && <p className="ad-page-header__subtitle">{subtitle}</p>}
      </div>

      <div className="ad-page-header__actions">
        {showNotifications && (
          <Link
            to="/admin/notifications"
            className="ad-page-header__alerts"
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
            title="Notifications"
          >
            <Bell size={18} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="ad-page-header__badge" aria-hidden="true">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
        )}
        {showProfile && (
          <Link
            to="/admin/profile"
            className="ad-page-header__profile"
            aria-label="Open profile"
            title="My profile"
          >
            <ProfileAvatar name={profileName} profilePhoto={profilePhoto} />
          </Link>
        )}
        {actions && <div className="ad-page-header__page-actions">{actions}</div>}
      </div>
    </header>
  );
}
