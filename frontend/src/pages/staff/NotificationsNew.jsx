/**
 * NotificationsNew.jsx  –  Staff notifications page
 *
 * Fix: service stores `n.read` (boolean), NOT `n.unread`.
 * Unread = items where `n.read === false`.
 */

import { Bell, CheckCheck } from 'lucide-react';
import { colors, typography } from '../../theme/tokens';

export default function NotificationsNew({
  notifications = [],
  onNotificationRead,
  onMarkAllRead,
}) {
  /* ── field fix: read === false means unread ── */
  const unread = notifications.filter(n => !n.read);
  const read   = notifications.filter(n =>  n.read);

  return (
    <div className="st-nf-page">
      {/* Header */}
      <div className="st-nf-head">
        <div>
          <h1 className="st-nf-title">Notifications</h1>
          <p className="st-nf-sub">{unread.length} unread</p>
        </div>
        {unread.length > 0 && (
          <button type="button" className="st-nf-mark-all" onClick={onMarkAllRead}>
            <CheckCheck width={15} height={15} strokeWidth={1.5} aria-hidden="true" />
            Mark all read
          </button>
        )}
      </div>

      {/* Two-column grid */}
      <div className="st-nf-grid">
        {/* Unread */}
        <section aria-label="Unread notifications">
          <div className="st-nf-col-title">Unread ({unread.length})</div>
          <div className="st-nf-card">
            {unread.length === 0 ? (
              <div className="st-nf-empty">
                <CheckCheck width={40} height={40} strokeWidth={1} aria-hidden="true" />
                <p>All caught up!</p>
              </div>
            ) : (
              unread.map(n => (
                <NotifItem
                  key={n.id}
                  notif={n}
                  isUnread
                  onClick={() => onNotificationRead && onNotificationRead(n)}
                />
              ))
            )}
          </div>
        </section>

        {/* Read */}
        <section aria-label="Read notifications">
          <div className="st-nf-col-title">Read ({read.length})</div>
          <div className="st-nf-card">
            {read.length === 0 ? (
              <div className="st-nf-empty">
                <Bell width={40} height={40} strokeWidth={1} aria-hidden="true" />
                <p>No read notifications</p>
              </div>
            ) : (
              read.slice(0, 20).map(n => (
                <NotifItem key={n.id} notif={n} isUnread={false} />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function NotifItem({ notif, isUnread, onClick }) {
  const fmtTime = iso => {
    if (!iso) return '';
    return new Date(iso).toLocaleString('en-PH', {
      month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit',
    });
  };

  return (
    <div
      className={`st-nf-item${isUnread ? ' st-nf-item--unread' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? e => e.key === 'Enter' && onClick() : undefined}
    >
      <div className={`st-nf-icon${isUnread ? ' st-nf-icon--unread' : ''}`} aria-hidden="true">
        <Bell width={15} height={15} strokeWidth={1.5} />
      </div>
      <div className="st-nf-body">
        <div className={`st-nf-item-title${isUnread ? ' st-nf-item-title--unread' : ''}`}>
          {notif.title}
        </div>
        {notif.text && <div className="st-nf-item-text">{notif.text}</div>}
        <div className="st-nf-item-time">{fmtTime(notif.at)}</div>
      </div>
      {isUnread && <div className="st-nf-dot" aria-hidden="true" />}
    </div>
  );
}
