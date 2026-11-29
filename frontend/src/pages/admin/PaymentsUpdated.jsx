import { useState } from 'react';
import { FileDown } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import PageHeader from '../../components/shared/PageHeader';
import SummaryCards from '../../components/shared/SummaryCards';
import Table, { TableButton } from '../../components/shared/Table';
import StatusTag from '../../components/shared/StatusTag';
import { colors, typography } from '../../theme/tokens';

/**
 * Payments Page - Restyled Admin Portal
 * 
 * Full-width teal header with filter dropdowns in table toolbar,
 * and professional payment transaction table with status tags.
 */

// Sample payment data
const MOCK_PAYMENTS = [
  {
    id: 'PAY-2024-001',
    orderId: 'ORD-2024-001',
    customer: 'Maria Santos',
    method: 'GCash',
    amount: 175.00,
    status: 'Paid',
    date: '2024-01-15 09:35 AM',
  },
  {
    id: 'PAY-2024-002',
    orderId: 'ORD-2024-002',
    customer: 'John Dela Cruz',
    method: 'Cash',
    amount: 250.00,
    status: 'Paid',
    date: '2024-01-15 08:20 AM',
  },
  {
    id: 'PAY-2024-003',
    orderId: 'ORD-2024-003',
    customer: 'Sofia Garcia',
    method: 'Card',
    amount: 320.00,
    status: 'Pending',
    date: '2024-01-15 07:50 AM',
  },
  {
    id: 'PAY-2024-004',
    orderId: 'ORD-2024-004',
    customer: 'Carlos Martinez',
    method: 'GCash',
    amount: 126.00,
    status: 'Paid',
    date: '2024-01-14 04:35 PM',
  },
  {
    id: 'PAY-2024-005',
    orderId: 'ORD-2024-005',
    customer: 'Ana Rodriguez',
    method: 'Cash',
    amount: 200.00,
    status: 'Paid',
    date: '2024-01-14 02:20 PM',
  },
  {
    id: 'PAY-2024-006',
    orderId: 'ORD-2024-006',
    customer: 'Miguel Ramos',
    method: 'Card',
    amount: 260.00,
    status: 'Pending',
    date: '2024-01-15 10:05 AM',
  },
  {
    id: 'PAY-2024-007',
    orderId: 'ORD-2024-007',
    customer: 'Elena Cruz',
    method: 'GCash',
    amount: 150.00,
    status: 'Paid',
    date: '2024-01-15 06:25 AM',
  },
  {
    id: 'PAY-2024-008',
    orderId: 'ORD-2024-008',
    customer: 'Ricardo Santos',
    method: 'Cash',
    amount: 225.00,
    status: 'Paid',
    date: '2024-01-14 03:50 PM',
  },
  {
    id: 'PAY-2024-009',
    orderId: 'ORD-2024-009',
    customer: 'Patricia Flores',
    method: 'Card',
    amount: 280.00,
    status: 'Failed',
    date: '2024-01-14 01:35 PM',
  },
  {
    id: 'PAY-2024-010',
    orderId: 'ORD-2024-010',
    customer: 'David Reyes',
    method: 'GCash',
    amount: 190.00,
    status: 'Pending',
    date: '2024-01-15 10:35 AM',
  },
  {
    id: 'PAY-2024-011',
    orderId: 'ORD-2024-011',
    customer: 'Carmen Diaz',
    method: 'Cash',
    amount: 275.00,
    status: 'Paid',
    date: '2024-01-15 05:55 AM',
  },
  {
    id: 'PAY-2024-012',
    orderId: 'ORD-2024-012',
    customer: 'Luis Morales',
    method: 'Card',
    amount: 240.00,
    status: 'Paid',
    date: '2024-01-15 07:15 AM',
  },
  {
    id: 'PAY-2024-013',
    orderId: 'ORD-2024-013',
    customer: 'Isabel Fernandez',
    method: 'GCash',
    amount: 140.00,
    status: 'Paid',
    date: '2024-01-14 05:05 PM',
  },
  {
    id: 'PAY-2024-014',
    orderId: 'ORD-2024-014',
    customer: 'Roberto Castillo',
    method: 'Cash',
    amount: 210.00,
    status: 'Pending',
    date: '2024-01-14 04:20 PM',
  },
  {
    id: 'PAY-2024-015',
    orderId: 'ORD-2024-015',
    customer: 'Gloria Mendez',
    method: 'Card',
    amount: 300.00,
    status: 'Paid',
    date: '2024-01-14 11:50 AM',
  },
];

export default function PaymentsUpdated() {
  const [methodFilter, setMethodFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Calculate summary values
  const collectedToday = MOCK_PAYMENTS
    .filter(p => p.status === 'Paid' && p.date.includes('2024-01-15'))
    .reduce((sum, p) => sum + p.amount, 0);
  
  const pending = MOCK_PAYMENTS
    .filter(p => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);
  
  const refunds = 0; // No refunds in sample data

  // Summary cards config
  const summaryCards = [
    { id: 'collected', label: 'Collected Today', value: `₱${collectedToday.toFixed(2)}` },
    { id: 'pending', label: 'Pending', value: `₱${pending.toFixed(2)}` },
    { id: 'refunds', label: 'Refunds', value: `₱${refunds.toFixed(2)}` },
  ];

  const accentColors = {
    collected: '#1E7E62',
    pending: '#C58B2A',
    refunds: '#B42318',
  };

  // Filter payments
  const filteredPayments = MOCK_PAYMENTS.filter(payment => {
    const methodMatch = methodFilter === 'All' || payment.method === methodFilter;
    const statusMatch = statusFilter === 'All' || payment.status === statusFilter;
    return methodMatch && statusMatch;
  });

  // Table columns
  const columns = [
    {
      key: 'id',
      header: 'Payment ID',
      render: (value) => (
        <a
          href="#"
          style={{
            color: colors.primary,
            textDecoration: 'none',
            fontWeight: typography.weight.medium,
            fontVariantNumeric: 'tabular-nums',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.textDecoration = 'underline';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.textDecoration = 'none';
          }}
        >
          {value}
        </a>
      ),
    },
    {
      key: 'orderId',
      header: 'Order ID',
      render: (value) => (
        <a
          href="#"
          style={{
            color: colors.primary,
            textDecoration: 'none',
            fontWeight: typography.weight.medium,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.textDecoration = 'underline';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.textDecoration = 'none';
          }}
        >
          {value}
        </a>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
    },
    {
      key: 'method',
      header: 'Method',
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      numeric: true,
      render: (value) => `₱${value.toFixed(2)}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <StatusTag status={value} showDot />,
    },
    {
      key: 'date',
      header: 'Date',
      render: (value) => (
        <span style={{ color: colors.textMuted, fontSize: typography.size.label }}>
          {value}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
          <TableButton
            variant="primary"
            onClick={(e) => {
              e.stopPropagation();
              console.log('View payment:', row.id);
            }}
          >
            View
          </TableButton>
        </div>
      ),
    },
  ];

  const handleExport = () => {
    console.log('Exporting payments...');
  };

  // Toolbar with filters
  const toolbar = (
    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
      <label style={{ fontSize: typography.size.label, color: colors.textMuted }}>
        Method:
      </label>
      <select
        value={methodFilter}
        onChange={(e) => setMethodFilter(e.target.value)}
        style={{
          height: '28px',
          padding: '0 8px',
          fontSize: typography.size.label,
          fontWeight: typography.weight.medium,
          border: '1px solid #D3E7EA',
          backgroundColor: '#FFFFFF',
          color: colors.text,
          cursor: 'pointer',
          borderRadius: 0,
        }}
      >
        <option value="All">All</option>
        <option value="Cash">Cash</option>
        <option value="GCash">GCash</option>
        <option value="Card">Card</option>
      </select>

      <label style={{ fontSize: typography.size.label, color: colors.textMuted }}>
        Status:
      </label>
      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        style={{
          height: '28px',
          padding: '0 8px',
          fontSize: typography.size.label,
          fontWeight: typography.weight.medium,
          border: '1px solid #D3E7EA',
          backgroundColor: '#FFFFFF',
          color: colors.text,
          cursor: 'pointer',
          borderRadius: 0,
        }}
      >
        <option value="All">All</option>
        <option value="Paid">Paid</option>
        <option value="Pending">Pending</option>
        <option value="Failed">Failed</option>
      </select>

      <span style={{ marginLeft: 'auto', fontSize: typography.size.label, color: colors.textMuted }}>
        {filteredPayments.length} payments
      </span>
    </div>
  );

  return (
    <AdminLayout unreadCount={3}>
      <PageHeader
        title="Payments"
        subtitle="Track and manage payment transactions"
        actionLabel="Export Payments"
        actionIcon={FileDown}
        onAction={handleExport}
      />

      <SummaryCards
        cards={summaryCards}
        activeCard={null}
        onCardClick={() => {}}
        accentColors={accentColors}
      />

      <div style={{ padding: '0 24px 24px' }}>
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
          }}
        >
          <Table
            columns={columns}
            data={filteredPayments}
            toolbar={toolbar}
          />
        </div>
      </div>
    </AdminLayout>
  );
}
