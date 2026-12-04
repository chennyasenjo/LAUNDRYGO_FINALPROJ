import AnimatedIcon from "../AnimatedIcon.jsx";

const iconNames = {
  order: "package",
  payment: "wallet",
  completed: "package-check",
  warning: "triangle-alert",
};

const iconTones = {
  order: { background: "#CFF0F7", color: "#0E7490" },
  payment: { background: "#FED7AA", color: "#EA580C" },
  completed: { background: "#D1FAE5", color: "#059669" },
  warning: { background: "#FEF0D0", color: "#D97706" },
};

export default function NotificationTable({
  groups,
  selectedId,
  onSelect,
  onDoubleClick,
  getSummary,
  onDismiss,
  showNeedsActionIndicator = true,
  openDetailsOnKeyboard = true,
}) {
  const hasNotifications = groups.some(([, items]) => items.length > 0);

  if (!hasNotifications) {
    return (
      <div className="notif-empty">
        <AnimatedIcon name="bell" size={32} className="notif-empty-icon" />
        <p className="notif-empty-text">No notifications</p>
      </div>
    );
  }

  return (
    <div className="ptbl-wrap notif-table-wrap" role="region" aria-label="Notifications list" tabIndex={0}>
      <table className="ptbl-table notif-table">
        <thead>
          <tr>
            <th scope="col">Notification</th>
            <th scope="col">Order</th>
            <th scope="col" className="text-right">Time</th>
          </tr>
        </thead>
        {groups.map(([group, items]) => items.length > 0 && (
          <tbody key={group}>
            <tr className="notif-table-group">
              <th scope="rowgroup" colSpan="3">{group}</th>
            </tr>
            {items.map(item => {
              const isRead = item.isRead ?? item.read;
              const needsAction = Boolean(item.needsAction && !item.resolvedAt);
              const tone = iconTones[item.type] || { background: "#E0F2FE", color: "#0284C7" };
              const icon = iconNames[item.type] || "bell";
              const occurredAt = item.createdAt ?? item.at;
              const dateTime = occurredAt instanceof Date ? occurredAt.toISOString() : occurredAt;

              return (
                <tr
                  key={item.id}
                  className={`notif-table-row${item.id === selectedId ? " selected" : ""}${!isRead ? " unread" : ""}${needsAction && showNeedsActionIndicator ? " urgent" : ""}`}
                  onDoubleClick={() => onDoubleClick?.(item)}
                >
                  <td>
                    <div className={`notif-row-cell${onDismiss ? " with-dismiss" : ""}`}>
                      <button
                        type="button"
                        className="notif-row-select"
                        onClick={() => onSelect(item)}
                        onKeyDown={event => {
                          if (openDetailsOnKeyboard && (event.key === "Enter" || event.key === " ")) {
                            onDoubleClick?.(item);
                          }
                        }}
                        aria-pressed={item.id === selectedId}
                      >
                        <span className="notif-card-icon" style={{ background: tone.background, color: tone.color }}>
                          <AnimatedIcon name={icon} size={19} />
                        </span>
                        <span className="notif-row-body">
                          <span className="notif-card-title">
                            {!isRead && <span className="notif-unread-dot" />}
                            <span className={isRead ? "" : "is-unread"}>{item.title}</span>
                          </span>
                          <span className="notif-card-subtitle">{getSummary(item)}</span>
                          <span className="notif-mobile-meta">
                            <span>{item.orderId ? `#${item.orderId}` : "No linked order"}</span>
                            <span>{dateTime ? <time dateTime={dateTime}>{dateTimeLabel(item)}</time> : ""}</span>
                          </span>
                          {needsAction && showNeedsActionIndicator && <span className="notif-row-action">Needs action</span>}
                        </span>
                      </button>
                      {onDismiss && (
                        <button
                          type="button"
                          className="notif-row-dismiss"
                          aria-label={`Dismiss ${item.title}`}
                          onClick={() => onDismiss(item)}
                        >
                          <AnimatedIcon name="x" size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="notif-order-cell">{item.orderId ? `#${item.orderId}` : "—"}</td>
                  <td className="text-right">
                    <time className="notif-table-time" dateTime={dateTime || undefined}>
                      {dateTimeLabel(item)}
                    </time>
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

function dateTimeLabel(item) {
  const value = item.createdAt ?? item.at;
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}
