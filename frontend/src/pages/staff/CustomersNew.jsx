import { useState } from 'react';
import { Card, Table } from '../../components/shared';
import { colors, typography } from '../../theme/tokens';

export default function CustomersNew({ customers = [], setSelected }) {
  const [searchQuery, setSearchQuery] = useState('');
  
  const filteredCustomers = customers.filter(customer => {
    if (!searchQuery) return true;
    return customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           customer.phone.toLowerCase().includes(searchQuery.toLowerCase());
  });
  
  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (name) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '24px', height: '24px', backgroundColor: colors.primaryTint, color: colors.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: typography.size.label, fontWeight: typography.weight.semibold }}>
            {name[0].toUpperCase()}
          </div>
          <span>{name}</span>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Contact',
      render: (phone) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{phone}</span>,
    },
    {
      key: 'orderCount',
      header: 'Total Orders',
      align: 'right',
      numeric: true,
    },
    {
      key: 'activeOrders',
      header: 'Active',
      align: 'right',
      numeric: true,
    },
  ];
  
  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: typography.weight.semibold, color: colors.text, marginBottom: '4px' }}>
          Customers
        </h1>
        <p style={{ fontSize: typography.size.base, color: colors.textMuted }}>
          Manage customer information
        </p>
      </div>
      
      {/* Toolbar */}
      <div style={{ marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search customers..."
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
          {filteredCustomers.length} customers
        </div>
      </div>
      
      {/* Table */}
      <Card noPadding>
        <Table columns={columns} data={filteredCustomers} />
      </Card>
    </div>
  );
}
