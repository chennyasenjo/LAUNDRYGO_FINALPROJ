import { useState } from 'react';
import { Table, TableButton, StatusTag } from '../../components/shared';
import { colors, typography } from '../../theme/tokens';
import { Eye } from 'lucide-react';

/**
 * Orders Page (Queue)
 * 
 * Underline tabs with counts: All, Pending, Washing, Ready, Delivered
 * Toolbar: search, status filter, service filter, date filter, sort
 * Table with quick status actions using TableButton component
 */

export default function QueueNew({ orders = [], setSelected, updateOrder }) {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [acceptingOrderId, setAcceptingOrderId] = useState(null);

  async function handleAccept(orderId, event) {
    event.stopPropagation();
    if (!updateOrder || acceptingOrderId) return;

    setAcceptingOrderId(orderId);
    try {
      await updateOrder(orderId, { acceptIt: true });
    } finally {
      setAcceptingOrderId(null);
    }
  }

  const tabs = [
    { key: 'all', label: 'All', count: orders.length },
    { key: 'pending', label: 'Pending', count: orders.filter(o => o.status === 'Pending Approval').length },
    { key: 'washing', label: 'Washing', count: orders.filter(o => ['Washing', 'Drying', 'Folding'].includes(o.status)).length },
    { key: 'ready', label: 'Ready', count: orders.filter(o => o.status === 'Ready for Pickup').length },
    { key: 'delivered', label: 'Delivered', count: orders.filter(o => o.status === 'Released').length },
  ];

  const filteredOrders = orders.filter(order => {
    if (activeTab === 'pending') return order.status === 'Pending Approval';
    if (activeTab === 'washing') return ['Washing', 'Drying', 'Folding'].includes(order.status);
    if (activeTab === 'ready') return order.status === 'Ready for Pickup';
    if (activeTab === 'delivered') return order.status === 'Released';
    return true;
  }).filter(order => {
    if (!searchQuery) return true;
    return order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
           order.customer.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const columns = [
    {
      key: 'id',
      header: 'Order ID',
      render: (id) => (
        <span style={{ 
          color: colors.primary,
          fontWeight: typography.weight.medium,
          fontVariantNumeric: 'tabular-nums',
        }}>
          {id}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
    },
    {
      key: 'service',
      header: 'Service',
    },
    {
      key: 'weight',
      header: 'Weight',
      align: 'right',
      numeric: true,
      render: (weight) => weight ? `${Number(weight).toFixed(1)} kg` : '—',
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      numeric: true,
      render: (total) => `₱${Number(total).toFixed(2)}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (status) => <StatusTag status={status} showDot />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (createdAt) => {
        const date = new Date(createdAt);
        return (
          <span style={{ fontSize: typography.size.label, color: colors.textMuted }}>
            {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
          <TableButton 
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              setSelected(row);
            }}
            icon={<Eye size={14} strokeWidth={1.5} />}
          >
            View
          </TableButton>
          {row.status === 'Pending Approval' && (
            <TableButton 
              variant="primary"
              disabled={acceptingOrderId !== null}
              onClick={(e) => {
                handleAccept(row.id, e);
              }}
            >
              {acceptingOrderId === row.id ? 'Accepting…' : 'Accept'}
            </TableButton>
          )}
          {row.status === 'Ready for Pickup' && (
            <TableButton 
              variant="primary"
              onClick={(e) => {
                e.stopPropagation();
                console.log('Release order:', row.id);
              }}
            >
              Release
            </TableButton>
          )}
        </div>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 
          style={{
            fontSize: '18px',
            fontWeight: typography.weight.semibold,
            letterSpacing: typography.letterSpacing.tight,
            color: colors.text,
            marginBottom: '4px',
          }}
        >
          Orders
        </h1>
        <p style={{ fontSize: typography.size.base, color: colors.textMuted }}>
          Manage all laundry orders
        </p>
      </div>

      {/* Tabs */}
      <div 
        style={{
          borderBottom: `1px solid ${colors.border}`,
          marginBottom: '24px',
          display: 'flex',
          gap: '24px',
        }}
      >
        {tabs.map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                position: 'relative',
                padding: '12px 0',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                fontSize: typography.size.base,
                fontWeight: typography.weight.medium,
                color: isActive ? colors.primary : colors.textMuted,
                borderBottom: isActive ? `2px solid ${colors.primary}` : '2px solid transparent',
                marginBottom: '-1px',
              }}
            >
              {tab.label}
              {tab.count > 0 && (
                <span
                  style={{
                    marginLeft: '8px',
                    padding: '2px 6px',
                    backgroundColor: isActive ? colors.primaryTint : colors.status.draft.bg,
                    color: isActive ? colors.primary : colors.textMuted,
                    fontSize: typography.size.label,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div style={{ marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search orders..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            flex: 1,
            maxWidth: '320px',
            height: '32px',
            padding: '0 12px',
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
            fontSize: typography.size.base,
          }}
        />
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: typography.size.base, color: colors.textMuted }}>
          {filteredOrders.length} orders
        </div>
      </div>

      {/* Table - no Card wrapper, Table has its own frame */}
      <Table 
        columns={columns}
        data={filteredOrders}
        onRowClick={(row) => setSelected(row)}
      />
    </div>
  );
}
