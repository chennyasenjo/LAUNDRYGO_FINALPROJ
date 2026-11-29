import { useState } from 'react';
import { Card, Table, TableButton, StatusTag } from '../../components/shared';
import { colors, typography } from '../../theme/tokens';
import { QrCode } from 'lucide-react';

export default function PickupNew({ orders = [], updateOrder, flash }) {
  const [activeTab, setActiveTab] = useState('pickups');
  
  const pickupOrders = orders.filter(o => o.status === 'Ready for Pickup');
  const deliveredOrders = orders.filter(o => o.status === 'Released');
  
  const displayOrders = activeTab === 'pickups' ? pickupOrders : deliveredOrders;
  
  const columns = [
    {
      key: 'id',
      header: 'Order ID',
      render: (id) => (
        <span style={{ color: colors.primary, fontWeight: typography.weight.medium, fontVariantNumeric: 'tabular-nums' }}>
          {id}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
    },
    {
      key: 'phone',
      header: 'Contact',
      render: (phone) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{phone}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (status) => <StatusTag status={status} showDot />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, row) => (
        activeTab === 'pickups' ? (
          <TableButton 
            variant="primary"
            onClick={(e) => {
              e.stopPropagation();
              updateOrder(row.id, { advanceIt: true });
              flash('Order marked as picked up');
            }}
          >
            Mark as Picked Up
          </TableButton>
        ) : null
      ),
    },
  ];
  
  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: typography.weight.semibold, color: colors.text, marginBottom: '4px' }}>
          Pickup
        </h1>
        <p style={{ fontSize: typography.size.base, color: colors.textMuted }}>
          Manage pickups and deliveries
        </p>
      </div>
      
      {/* Tabs */}
      <div style={{ borderBottom: `1px solid ${colors.border}`, marginBottom: '24px', display: 'flex', gap: '24px' }}>
        {['pickups', 'deliveries'].map(tab => {
          const isActive = activeTab === tab;
          const count = tab === 'pickups' ? pickupOrders.length : deliveredOrders.length;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 0',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                fontSize: typography.size.base,
                fontWeight: typography.weight.medium,
                color: isActive ? colors.primary : colors.textMuted,
                borderBottom: isActive ? `2px solid ${colors.primary}` : '2px solid transparent',
                marginBottom: '-1px',
                textTransform: 'capitalize',
              }}
            >
              {tab}
              <span style={{ marginLeft: '8px', padding: '2px 6px', backgroundColor: isActive ? colors.primaryTint : colors.status.draft.bg, color: isActive ? colors.primary : colors.textMuted, fontSize: typography.size.label }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>
      
      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" style={{ marginBottom: '24px' }}>
        <Card>
          <div style={{ fontSize: typography.size.label, color: colors.textMuted, marginBottom: '4px' }}>Scheduled</div>
          <div style={{ fontSize: '24px', fontWeight: typography.weight.semibold, color: colors.text }}>{pickupOrders.length}</div>
        </Card>
        <Card>
          <div style={{ fontSize: typography.size.label, color: colors.textMuted, marginBottom: '4px' }}>Completed</div>
          <div style={{ fontSize: '24px', fontWeight: typography.weight.semibold, color: colors.text }}>{deliveredOrders.length}</div>
        </Card>
        <Card>
          <div style={{ fontSize: typography.size.label, color: colors.textMuted, marginBottom: '4px' }}>Remaining</div>
          <div style={{ fontSize: '24px', fontWeight: typography.weight.semibold, color: colors.text }}>{pickupOrders.length}</div>
        </Card>
      </div>
      
      {/* Table - no Card wrapper */}
      {displayOrders.length > 0 ? (
        <Table columns={columns} data={displayOrders} />
      ) : (
        <div style={{ textAlign: 'center', padding: '48px', color: colors.textMuted }}>
          <QrCode size={48} strokeWidth={1.5} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
          <p>No {activeTab} at the moment</p>
        </div>
      )}
    </div>
  );
}
