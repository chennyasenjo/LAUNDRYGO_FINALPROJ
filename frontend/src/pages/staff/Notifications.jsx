import React from 'react';
import StaffAreaHeader from './StaffAreaHeader';
import { PageHeading } from './StaffUi';
import Icon from './Icon';

export default function Notifications({
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onNotifications,
  onProfile,
  unreadCount
}) {
  const unread = notifications.filter(item => item.unread).length;

  return (
    <div className="staff-notifications-page">
      <StaffAreaHeader
        title="Notifications"
        subtitle={`${unread} unread`}
        unreadCount={unreadCount ?? unread}
        onNotifications={onNotifications}
        onProfile={onProfile}
      />

      <div className="staff-screen-heading">
        <PageHeading
          eyebrow="TEAM UPDATES"
          title="Notifications"
          subtitle="Recent order, payment, and pickup activity."
        />
      </div>

      <div className="staff-notifications-content">
        <div className="staff-notifications-title">
          <div>
            <b>Recent activity</b>
            <small>Updates for your counter shift</small>
          </div>

          {unread > 0 && (
            <button type="button" onClick={onMarkAllNotificationsRead}>
              Mark all read
            </button>
          )}
        </div>

        {notifications.map(item => (
          <button
            type="button"
            key={item.id}
            className={`staff-notification-card ${item.unread ? 'unread' : ''}`}
            aria-label={`${item.unread ? 'Unread: ' : ''}${item.title}. ${item.body}. ${item.time}`}
            onClick={() => onMarkNotificationRead?.(item.id)}
          >
            <span className={`notification-icon ${item.tone || 'blue'}`}>
              <Icon name={item.icon || 'orders'} size={18} />
            </span>

            <span className="notification-copy">
              <b>{item.title}</b>
              <small>{item.body}</small>
              <em>{item.time}</em>
            </span>

            {item.unread && (
              <i className="notification-unread-dot" aria-hidden="true" />
            )}
          </button>
        ))}

        {notifications.length === 0 && (
          <div className="staff-notifications-empty">
            <span><Icon name="bell" size={23} /></span>
            <b>You’re all caught up</b>
            <small>New order and pickup updates will appear here.</small>
          </div>
        )}
      </div>
    </div>
  );
}
