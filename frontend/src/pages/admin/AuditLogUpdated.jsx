import { useState } from 'react';
import { FileDown, User, Package, Settings, Shield } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { PageHeader, Table } from '../../components/shared';
import { colors, typography, spacing } from '../../theme/tokens';

/**
 * Admin Audit Log Page (Restyled)
 * 
 * Comprehensive audit trail with filters for action type and user.
 * No row actions - read-only view with timestamps, users, actions, targets, and IPs.
 */

const ACTION_TYPES = ['All Actions', 'Order', 'Payment', 'User', 'Settings', 'Service'];
const USERS = ['All Users', 'Admin', 'Juan Dela Cruz', 'Maria Santos', 'Pedro Lopez'];

// Sample data
const SAMPLE_AUDIT_LOG = [
  {
    id: '1',
    timestamp: '2024-01-15 10:32:15',
    user: 'Admin',
    action: 'Updated order status',
    target: 'ORD-1234',
    ip: '192.168.1.105',
    actionType: 'Order',
  },
  {
    id: '2',
    timestamp: '2024-01-15 10:28:42',
    user: 'Juan Dela Cruz',
    action: 'Confirmed payment',
    target: 'PAY-891',
    ip: '192.168.1.108',
    actionType: 'Payment',
  },
  {
    id: '3',
    timestamp: '2024-01-15 10:15:33',
    user: 'Admin',
    action: 'Created user account',
    target: 'Lisa Garcia',
    ip: '192.168.1.105',
    actionType: 'User',
  },
  {
    id: '4',
    timestamp: '2024-01-15 09:45:12',
    user: 'Admin',
    action: 'Updated service pricing',
    target: 'Wash & Fold',
    ip: '192.168.1.105',
    actionType: 'Service',
  },
  {
    id: '5',
    timestamp: '2024-01-15 09:32:48',
    user: 'Maria Santos',
    action: 'Accepted order',
    target: 'ORD-1236',
    ip: '192.168.1.112',
    actionType: 'Order',
  },
  {
    id: '6',
    timestamp: '2024-01-15 09:18:21',
    user: 'Admin',
    action: 'Changed shop settings',
    target: 'Operating Hours',
    ip: '192.168.1.105',
    actionType: 'Settings',
  },
  {
    id: '7',
    timestamp: '2024-01-15 08:52:34',
    user: 'Pedro Lopez',
    action: 'Rejected order',
    target: 'ORD-1221',
    ip: '192.168.1.115',
    actionType: 'Order',
  },
  {
    id: '8',
    timestamp: '2024-01-14 17:45:11',
    user: 'Admin',
    action: 'Deactivated user',
    target: 'Carlos Mendoza',
    ip: '192.168.1.105',
    actionType: 'User',
  },
  {
    id: '9',
    timestamp: '2024-01-14 16:33:52',
    user: 'Juan Dela Cruz',
    action: 'Recorded weight',
    target: 'ORD-1238',
    ip: '192.168.1.108',
    actionType: 'Order',
  },
  {
    id: '10',
    timestamp: '2024-01-14 15:22:16',
    user: 'Admin',
    action: 'Added new service',
    target: 'Express Laundry',
    ip: '192.168.1.105',
    actionType: 'Service',
  },
  {
    id: '11',
    timestamp: '2024-01-14 14:08:45',
    user: 'Maria Santos',
    action: 'Released order',
    target: 'ORD-1216',
    ip: '192.168.1.112',
    actionType: 'Order',
  },
  {
    id: '12',
    timestamp: '2024-01-14 13:42:33',
    user: 'Admin',
    action: 'Updated payment method',
    target: 'GCash',
    ip: '192.168.1.105',
    actionType: 'Settings',
  },
  {
    id: '13',
    timestamp: '2024-01-14 12:15:28',
    user: 'Admin',
    action: 'Issued refund',
    target: 'PAY-874',
    ip: '192.168.1.105',
    actionType: 'Payment',
  },
  {
    id: '14',
    timestamp: '2024-01-14 11:38:19',
    user: 'Pedro Lopez',
    action: 'Advanced order status',
    target: 'ORD-1203',
    ip: '192.168.1.115',
    actionType: 'Order',
  },
  {
    id: '15',
    timestamp: '2024-01-14 10:52:04',
    user: 'Admin',
    action: 'Reset user password',
    target: 'Ana Reyes',
    ip: '192.168.1.105',
    actionType: 'User',
  },
];

function getActionIcon(actionType) {
  switch (actionType) {
    case 'Order':
      return Package;
    case 'Payment':
      return Shield;
    case 'User':
      return User;
    case 'Settings':
    case 'Service':
      return Settings;
    default:
      return Shield;
  }
}

export default function AuditLogUpdated() {
  const [selectedActionType, setSelectedActionType] = useState('All Actions');
  const [selectedUser, setSelectedUser] = useState('All Users');
  
  // Filter logs
  const filteredLogs = SAMPLE_AUDIT_LOG.filter(log => {
    const actionMatch = selectedActionType === 'All Actions' || log.actionType === selectedActionType;
    const userMatch = selectedUser === 'All Users' || log.user === selectedUser;
    return actionMatch && userMatch;
  });
  
  const handleExport = () => {
    console.log('Export audit log');
  };
  
  const tableColumns = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      numeric: true,
      render: (timestamp) => (
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
          {timestamp}
        </span>
      ),
    },
    {
      key: 'user',
      header: 'User',
      render: (user, row) => {
        const Icon = getActionIcon(row.actionType);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '24px',
                height: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.primaryTint,
                borderRadius: 0,
              }}
            >
              <Icon size={12} strokeWidth={1.5} style={{ color: colors.primary }} />
            </div>
            <span style={{ fontWeight: typography.weight.medium }}>{user}</span>
          </div>
        );
      },
    },
    {
      key: 'action',
      header: 'Action',
    },
    {
      key: 'target',
      header: 'Target',
      render: (target) => (
        <span style={{ fontWeight: typography.weight.medium, color: colors.primary }}>
          {target}
        </span>
      ),
    },
    {
      key: 'ip',
      header: 'IP Address',
      render: (ip) => (
        <span 
          style={{ 
            fontSize: typography.size.label, 
            color: colors.textMuted,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {ip}
        </span>
      ),
    },
  ];
  
  return (
    <AdminLayout unreadCount={3}>
      {/* Page Header Band */}
      <PageHeader
        title="Audit Log"
        subtitle="Complete activity history and security audit trail"
        actionLabel="Export Log"
        actionIcon={FileDown}
        onAction={handleExport}
      />
      
      {/* Page Content */}
      <div style={{ padding: '24px' }}>
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
            overflow: 'hidden',
          }}
        >
          <Table
            columns={tableColumns}
            data={filteredLogs}
            toolbar={
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {/* Action Type Filter */}
                <select
                  value={selectedActionType}
                  onChange={(e) => setSelectedActionType(e.target.value)}
                  style={{
                    height: '32px',
                    padding: '0 32px 0 12px',
                    fontSize: typography.size.base,
                    fontWeight: typography.weight.normal,
                    color: colors.text,
                    backgroundColor: colors.cardBg,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 0,
                    cursor: 'pointer',
                    appearance: 'none',
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%235A6F73' d='M2 4l4 4 4-4z'/%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 8px center',
                  }}
                >
                  {ACTION_TYPES.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                
                {/* User Filter */}
                <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  style={{
                    height: '32px',
                    padding: '0 32px 0 12px',
                    fontSize: typography.size.base,
                    fontWeight: typography.weight.normal,
                    color: colors.text,
                    backgroundColor: colors.cardBg,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 0,
                    cursor: 'pointer',
                    appearance: 'none',
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%235A6F73' d='M2 4l4 4 4-4z'/%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 8px center',
                  }}
                >
                  {USERS.map(user => (
                    <option key={user} value={user}>{user}</option>
                  ))}
                </select>
                
                {/* Result count */}
                <div
                  style={{
                    marginLeft: 'auto',
                    fontSize: typography.size.label,
                    color: colors.textMuted,
                  }}
                >
                  Showing {filteredLogs.length} {filteredLogs.length === 1 ? 'entry' : 'entries'}
                </div>
              </div>
            }
          />
        </div>
      </div>
    </AdminLayout>
  );
}
