import { useState } from 'react';
import { Bell, Package, Wallet, AlertCircle, CheckCircle } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { PageHeader, StatusTag } from '../../components/shared';
import { colors, typography } from '../../theme/tokens';

/**
 * Admin Notifications Page (Restyled)
 * 
 * Slim 48px list rows with square type icon, title, description, time
 * Unread rows #E8F3F4 with 2px teal left border
 * Underline tabs: All, Unread, Orders, Payments
 * Group by Today / Earlier with 11px muted labels
 */

// Sample data
const SAMPLE_NOTIFICATIONS = [
  {
    id: 'notif-001',
    type: 'payment',
    title: 'Payment submitted',
    description: 'Pedro Santos • ORD-2017 • ₱135',
    time: '1h ago',
    unread: true,
    category: 'payments',
    group: 'today',
  },
  {
    id: 'notif-002',
    type: 'order',
    title: 'New order received',
    description: 'Maria Cruz • Wash & Fold • ₱90',
    time: '2h ago',
    unread: true,
    category: 'orders',
    group: 'today',
  },
  {
    id: 'notif-003',
    type: 'warning',
    title: 'Order delayed in processing',
    description: 'Juan Dela Cruz • ORD-2015 • Drying for 6h',
    time: '6h ago',
    unread: false,
    category: 'orders',
    group: 'today',
  },
  {
    id: 'notif-004',
    type: 'completed',
    title: 'Order released',
    description: 'Anna Reyes • ORD-2016 • ₱180',
    time: '8h ago',
    unread: false,
    category: 'orders',
    group: 'today',
  },
  {
    id: 'notif-005',
    type: 'payment',
    title: 'Payment confirmed',
    description: 'Carlos Mendoza • ORD-2014 • ₱114',
    time: '1d ago',
    unread: false,
    category: 'payments',
    group: 'earlier',
  },
  {
    id: 'notif-006',
    type: 'order',
    title: 'Order status updated',
    description: 'Lisa Garcia • ORD-2013 • Ready for Pickup',
    time: '1d ago',
    unread: false,
    category: 'orders',
    group: 'earlier',
  },
  {
    id: 'notif-007',
    type: 'completed',
    title: 'Order completed',
    description: 'Mark Gonzalez • ORD-2012 • ₱220',
    time: '2d ago',
    unread: false,
    category: 'orders',
    group: 'earlier',
  },
];

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'orders', label: 'Orders' },
  { id: 'payments', label: 'Payments' },
];

function getTypeIcon(type) {
  switch (type) {
    case 'order':
      return Package;
    case 'payment':
      return Wallet;
    case 'warning':
      return AlertCircle;
    case 'completed':
      return CheckCircle;
    default:
      return Bell;
  }
}

function getTypeColor(type) {
  switch (type) {
    case 'order':
      return colors.primary;
    case 'payment':
      return '#C58B2A';
    case 'warning':
      return '#B42318';
    case 'completed':
      return '#1E7E62';
    default:
      return colors.textMuted;
  }
}

export default function NotificationsUpdated() {
  const [activeTab, setActiveTab] = useState('all');
  
  // Filter notifications
  const filteredNotifications = SAMPLE_NOTIFICATIONS.filter(notif => {
    if (activeTab === 'all') return true;
    if (activeTab === 'unread') return notif.unread;
    if (activeTab === 'orders') return notif.category === 'orders';
    if (activeTab === 'payments') return notif.category === 'payments';
    return true;
  });
  
  // Group notifications
  const todayNotifs = filteredNotifications.filter(n => n.group === 'today');
  const earlierNotifs = filteredNotifications.filter(n => n.group === 'earlier');
  
  const handleMarkAllRead = () => {
    console.log('Mark all as read');
  };
  
  return (
    <AdminLayout unreadCount={2}>
      {/* Page Header Band */}
      <PageHeader
        title="Notifications"
        subtitle="Stay updated on orders, payments, and system alerts"
        actionLabel="Mark all as read"
        onAction={handleMarkAllRead}
      />
      
      {/* Page Content */}
      <div style={{ padding: '24px' }}>
        {/* Tabs - Underline style */}
        <div
          style={{
            display: 'flex',
            gap: '24px',
            borderBottom: `1px solid ${colors.borderInner}`,
            marginBottom: '24px',
          }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count = tab.id === 'unread' 
              ? SAMPLE_NOTIFICATIONS.filter(n => n.unread).length 
              : tab.id === 'orders'
              ? SAMPLE_NOTIFICATIONS.filter(n => n.category === 'orders').length
              : tab.id === 'payments'
              ? SAMPLE_NOTIFICATIONS.filter(n => n.category === 'payments').length
              : SAMPLE_NOTIFICATIONS.length;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  position: 'relative',
                  padding: '12px 0',
                  fontSize: typography.size.base,
                  fontWeight: typography.weight.medium,
                  color: isActive ? colors.primary : colors.textMuted,
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  transition: 'color 150ms ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {tab.label}
                {count > 0 && (
                  <div
                    style={{
                      width: '16px',
                      height: '16px',
                      backgroundColor: isActive ? colors.primary : colors.textFaint,
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: typography.weight.medium,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 0,
                    }}
                  >
                    {count}
                  </div>
                )}
                {isActive && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: '2px',
                      backgroundColor: colors.primary,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
        
        {/* Notification List */}
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
            overflow: 'hidden',
          }}
        >
          {/* Today Group */}
          {todayNotifs.length > 0 && (
            <>
              <div
                style={{
                  padding: '8px 16px',
                  fontSize: typography.size.section,
                  fontWeight: typography.weight.medium,
                  color: colors.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: typography.letterSpacing.section,
                  backgroundColor: colors.toolbarBg,
                }}
              >
                Today
              </div>
              {todayNotifs.map((notif, idx) => {
                const Icon = getTypeIcon(notif.type);
                const iconColor = getTypeColor(notif.type);
                
                return (
                  <div
                    key={notif.id}
                    style={{
                      position: 'relative',
                      padding: '12px 16px',
                      minHeight: '48px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      borderBottom: idx < todayNotifs.length - 1 || earlierNotifs.length > 0 
                        ? `1px solid ${colors.borderInner}` 
                        : 'none',
                      backgroundColor: notif.unread ? '#E8F3F4' : 'transparent',
                      borderLeft: notif.unread ? `2px solid ${colors.primary}` : '2px solid transparent',
                      transition: 'background-color 150ms ease',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      if (!notif.unread) {
                        e.currentTarget.style.backgroundColor = colors.hover.tableRowBg;
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!notif.unread) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    {/* Icon */}
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} strokeWidth={1.5} style={{ color: iconColor }} />
                    </div>
                    
                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: typography.size.base,
                          fontWeight: typography.weight.medium,
                          color: colors.text,
                          marginBottom: '2px',
                        }}
                      >
                        {notif.title}
                      </div>
                      <div
                        style={{
                          fontSize: typography.size.label,
                          color: colors.textMuted,
                        }}
                      >
                        {notif.description}
                      </div>
                    </div>
                    
                    {/* Time */}
                    <div
                      style={{
                        fontSize: typography.size.label,
                        color: colors.textMuted,
                        flexShrink: 0,
                      }}
                    >
                      {notif.time}
                    </div>
                  </div>
                );
              })}
            </>
          )}
          
          {/* Earlier Group */}
          {earlierNotifs.length > 0 && (
            <>
              <div
                style={{
                  padding: '8px 16px',
                  fontSize: typography.size.section,
                  fontWeight: typography.weight.medium,
                  color: colors.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: typography.letterSpacing.section,
                  backgroundColor: colors.toolbarBg,
                }}
              >
                Earlier
              </div>
              {earlierNotifs.map((notif, idx) => {
                const Icon = getTypeIcon(notif.type);
                const iconColor = getTypeColor(notif.type);
                
                return (
                  <div
                    key={notif.id}
                    style={{
                      position: 'relative',
                      padding: '12px 16px',
                      minHeight: '48px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      borderBottom: idx < earlierNotifs.length - 1 ? `1px solid ${colors.borderInner}` : 'none',
                      backgroundColor: notif.unread ? '#E8F3F4' : 'transparent',
                      borderLeft: notif.unread ? `2px solid ${colors.primary}` : '2px solid transparent',
                      transition: 'background-color 150ms ease',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      if (!notif.unread) {
                        e.currentTarget.style.backgroundColor = colors.hover.tableRowBg;
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!notif.unread) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    {/* Icon */}
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} strokeWidth={1.5} style={{ color: iconColor }} />
                    </div>
                    
                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: typography.size.base,
                          fontWeight: typography.weight.medium,
                          color: colors.text,
                          marginBottom: '2px',
                        }}
                      >
                        {notif.title}
                      </div>
                      <div
                        style={{
                          fontSize: typography.size.label,
                          color: colors.textMuted,
                        }}
                      >
                        {notif.description}
                      </div>
                    </div>
                    
                    {/* Time */}
                    <div
                      style={{
                        fontSize: typography.size.label,
                        color: colors.textMuted,
                        flexShrink: 0,
                      }}
                    >
                      {notif.time}
                    </div>
                  </div>
                );
              })}
            </>
          )}
          
          {/* Empty state */}
          {filteredNotifications.length === 0 && (
            <div
              style={{
                padding: '48px',
                textAlign: 'center',
                color: colors.textMuted,
                fontSize: typography.size.base,
              }}
            >
              No notifications
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
