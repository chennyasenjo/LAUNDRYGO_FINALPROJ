import { useNavigate } from "react-router-dom";
import { Icon as PortalIcon } from "./shared/PortalIcon";
import Logo from "./shared/Logo.jsx";
import "./CustomerPageHeader.css";

export default function CustomerPageHeader({
  title,
  subtitle,
  actions = null,
  showBookNow = true,
  showBackButton = false,
  userName = "",
  unreadCount = 0,
}) {
  const navigate = useNavigate();
  const initials = userName.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

  return (
    <header className="customer-page-header">
      <div className="customer-page-header__inner">
        <div className="customer-page-header__top-row">
          {showBackButton && (
            <button
              type="button"
              className="customer-page-header__back"
              onClick={() => navigate("/profile")}
              aria-label="Back to profile"
            >
              <PortalIcon name="chevron-left" size={20} />
            </button>
          )}
          <div className="customer-page-header__brand">
            <Logo
              variant="teal"
              to="/dashboard"
              className="customer-page-header__logo"
            />
            <span className="customer-page-header__tagline">Fresh Clothes. Easy Tracking.</span>
          </div>
          <div className="customer-page-header__actions">
            {actions || (
              <>
                <button
                  type="button"
                  className="customer-page-header__icon"
                  onClick={() => navigate("/alerts")}
                  aria-label="Notifications"
                >
                  <PortalIcon name="bell" size={19} />
                  {unreadCount > 0 && <span className="customer-page-header__unread" />}
                </button>
                <button
                  type="button"
                  className="customer-page-header__avatar"
                  onClick={() => navigate("/profile")}
                  aria-label="Open profile"
                >
                  {initials}
                </button>
              </>
            )}
          </div>
        </div>
        <div className="customer-page-header__heading-row">
          <div className="customer-page-header__copy">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {showBookNow && !actions && (
              <button
                type="button"
                className="customer-page-header__action"
                onClick={() => navigate("/book")}
              >
                Book now
              </button>
          )}
        </div>
      </div>
    </header>
  );
}
