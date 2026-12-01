
import Icon from './Icon';

export default function StaffAreaHeader({
  title,
  subtitle,
  action,
  onAction,
  onNotifications,
  onProfile,
  unreadCount = 0
}) {
  return (
    <header className="st-portal-header">
      <div className="st-portal-header__copy">
        <p className="st-portal-header__eyebrow">STAFF WORKSPACE</p>
        <h1 className="st-portal-header__title">{title}</h1>
        {subtitle && <p className="st-portal-header__subtitle">{subtitle}</p>}
      </div>

      <div className="st-portal-header__actions">
        <span className="st-live-indicator">
          <i aria-hidden="true" />
          <Icon name="activity" size={14} />
          Live updates
        </span>

        <button
          type="button"
          className="st-portal-header__button"
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
          onClick={onNotifications}
        >
          <Icon name="bell" size={18} />
          <span>Notifications</span>
          <span className="st-portal-header__badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        </button>

        <button
          type="button"
          className="st-portal-header__button"
          aria-label="Open profile"
          onClick={onProfile}
        >
          <Icon name="user" size={18} />
          <span>Profile</span>
        </button>

        {action && (
          <button
            type="button"
            className="st-portal-header__button st-portal-header__button--primary"
            onClick={onAction}
          >
            <Icon name="plus" size={18} />
            <span>{action}</span>
          </button>
        )}
      </div>
    </header>
  );
}
