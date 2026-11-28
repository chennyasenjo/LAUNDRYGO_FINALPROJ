
import React from 'react';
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
    <header className="area-appbar">
      <div className="area-appbar-top">
        <div className="area-brand">
          <span><Icon name="brand" size={18} /></span>
          <b>LaundryGo</b>
        </div>

        <div className="area-actions">
          {action && (
            <button
              type="button"
              className="area-add-button"
              onClick={onAction}
            >
              <Icon name="plus" size={14} />
              {action}
            </button>
          )}

          <button
            type="button"
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
            className="area-bell"
            onClick={onNotifications}
          >
            <Icon name="bell" size={19} />

            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className="area-owner"
            aria-label="Staff profile"
            onClick={onProfile}
          >
            ST
          </button>
        </div>
      </div>

      <div className="area-title">
        <b>{title}</b>
        <small>{subtitle}</small>
      </div>
    </header>
  );
}
