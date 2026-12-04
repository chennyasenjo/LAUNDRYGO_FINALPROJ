
import Icon from './Icon';
import ProfileAvatar from '../../components/profile/ProfileAvatar.jsx';

export default function StaffAreaHeader({
  title,
  subtitle,
  action,
  onAction,
  quickScan,
  onNotifications,
  profileName = '',
  profilePhoto = null,
  onProfile,
  unreadCount = 0,
  shopStatus,
  dashboard = false,
  notificationsPage = false,
}) {
  return (
    <header className={`st-portal-header${dashboard ? ' st-portal-header--dashboard' : ''}${notificationsPage ? ' st-portal-header--notifications' : ''}`}>
      <div className="st-portal-header__copy">
        <div className="st-portal-header__eyebrow-row">
          <p className="st-portal-header__eyebrow">STAFF WORKSPACE</p>
          {shopStatus && <span className="st-portal-header__status"><i aria-hidden="true" />{shopStatus}</span>}
        </div>
        <h1 className="st-portal-header__title">{title}</h1>
        {subtitle && <p className="st-portal-header__subtitle">{subtitle}</p>}
      </div>

      <div className="st-portal-header__actions">
        {quickScan && (
          <button
            type="button"
            className="st-portal-header__button st-portal-header__button--scan"
            onClick={quickScan}
          >
            <Icon name="scan" size={16} />
            <span>Quick Scan</span>
          </button>
        )}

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

        {onNotifications && (
          <button
            type="button"
            className="st-portal-header__button st-portal-header__button--icon"
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
            title="Notifications"
            onClick={onNotifications}
          >
            <Icon name="bell" size={18} />
            {unreadCount > 0 && (
              <span className="st-portal-header__badge" aria-hidden="true">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        )}
        {onProfile && (
          <button
            type="button"
            className="st-portal-header__button st-portal-header__button--icon st-portal-header__button--profile"
            aria-label="Open profile"
            title="Open profile"
            onClick={onProfile}
          >
            <ProfileAvatar name={profileName} profilePhoto={profilePhoto} />
          </button>
        )}
      </div>
    </header>
  );
}
