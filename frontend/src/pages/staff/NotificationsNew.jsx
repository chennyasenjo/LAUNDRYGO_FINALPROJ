import { Card, Button, StatusTag } from '../../components/shared';
import { colors, typography } from '../../theme/tokens';
import { Bell, CheckCheck } from 'lucide-react';

export default function NotificationsNew({ 
  notifications = [], 
  onNotificationRead, 
  onMarkAllRead 
}) {
  const unreadNotifications = notifications.filter(n => n.unread);
  const readNotifications = notifications.filter(n => !n.unread);

  const NotificationItem = ({ notification }) => {
    const isUnread = notification.unread;
    
    return (
      <div
        onClick={() => onNotificationRead && onNotificationRead(notification)}
        style={{
          padding: '12px',
          borderBottom: `1px solid ${colors.border}`,
          backgroundColor: isUnread ? colors.primaryTint : colors.cardBg,
          cursor: 'pointer',
          transition: 'background-color 150ms ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = isUnread ? colors.primary : colors.hover.bg;
          e.currentTarget.style.borderLeftColor = colors.primary;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = isUnread ? colors.primaryTint : colors.cardBg;
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              backgroundColor: isUnread ? colors.primary : colors.border,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Bell size={16} strokeWidth={1.5} style={{ color: isUnread ? '#FFFFFF' : colors.textMuted }} />
          </div>
          <div className="flex-1">
            <div
              style={{
                fontSize: typography.size.base,
                fontWeight: isUnread ? typography.weight.semibold : typography.weight.normal,
                color: colors.text,
                marginBottom: '4px',
              }}
            >
              {notification.title}
            </div>
            <div
              style={{
                fontSize: typography.size.label,
                color: colors.textMuted,
                marginBottom: '8px',
              }}
            >
              {notification.body}
            </div>
            <div
              style={{
                fontSize: typography.size.label,
                color: colors.textFaint,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {new Date(notification.createdAt).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1
            style={{
              fontSize: '18px',
              fontWeight: typography.weight.semibold,
              color: colors.text,
              marginBottom: '4px',
            }}
          >
            Notifications
          </h1>
          <p style={{ fontSize: typography.size.base, color: colors.textMuted }}>
            {unreadNotifications.length} unread notifications
          </p>
        </div>
        
        {unreadNotifications.length > 0 && (
          <Button
            variant="ghost"
            onClick={onMarkAllRead}
          >
            <CheckCheck size={16} strokeWidth={1.5} />
            Mark all as read
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2" style={{ gap: '16px' }}>
        {/* Unread */}
        <Card title={`Unread (${unreadNotifications.length})`} noPadding>
          {unreadNotifications.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '48px 24px',
                color: colors.textMuted,
              }}
            >
              <CheckCheck size={48} strokeWidth={1.5} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p>No unread notifications</p>
            </div>
          ) : (
            <div>
              {unreadNotifications.map((notification) => (
                <NotificationItem key={notification.id} notification={notification} />
              ))}
            </div>
          )}
        </Card>

        {/* Read */}
        <Card title={`Read (${readNotifications.length})`} noPadding>
          {readNotifications.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '48px 24px',
                color: colors.textMuted,
              }}
            >
              <Bell size={48} strokeWidth={1.5} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p>No read notifications</p>
            </div>
          ) : (
            <div>
              {readNotifications.slice(0, 10).map((notification) => (
                <NotificationItem key={notification.id} notification={notification} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
