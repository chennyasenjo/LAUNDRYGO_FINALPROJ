import React from 'react';
import StaffAreaHeader from './StaffAreaHeader';
import Icon from './Icon';

export default function Notifications({ notifications = [], onMarkNotificationRead, onMarkAllNotificationsRead, onNotifications, onProfile }) {
  const unread = notifications.filter(item => item.unread).length;
  return <div className="staff-notifications-page">
    <StaffAreaHeader
  title="Notifications"
  subtitle={`${unread} unread`}
  unreadCount={unread}
  onNotifications={onNotifications}
  onProfile={onProfile}
/>  
    <div className="staff-notifications-content"><div className="staff-notifications-title"><div><b>Recent activity</b><small>Updates for your counter shift</small></div>{unread > 0&&<button onClick={onMarkAllNotificationsRead}>Mark all read</button>}</div>
      {notifications.map(item=><button key={item.id} className={`staff-notification-card ${item.unread?'unread':''}`} onClick={()=>onMarkNotificationRead?.(item.id)}><span className={`notification-icon ${item.tone||'blue'}`}><Icon name={item.icon||'orders'} size={17}/></span><span className="notification-copy"><b>{item.title}</b><small>{item.body}</small><em>{item.time}</em></span>{item.unread&&<i className="notification-unread-dot"/>}</button>)}
      {notifications.length===0&&<div className="staff-notifications-empty"><span><Icon name="bell" size={23}/></span><b>You’re all caught up</b><small>New order and pickup updates will appear here.</small></div>}
    </div>
  </div>;
}
