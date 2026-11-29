import { useState } from 'react';
import { FileDown, Eye, Edit } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import PageHeader from '../../components/shared/PageHeader';
import SummaryCards from '../../components/shared/SummaryCards';
import Table, { TableButton } from '../../components/shared/Table';
import StatusTag from '../../components/shared/StatusTag';
import { colors, typography, spacing } from '../../theme/tokens';

/**
 * Order Queue Page - Restyled Admin Portal
 * 
 * Full-width teal header, filter tabs overlapping the header,
 * and a professional data table with status tags and actions.
 */

// Sample order data
const MOCK_ORDERS = [
  {
    id: 'ORD-2024-001',
    customer: 'Maria Santos',
    service: 'Wash & Fold',
    weight: 3.5,
    total: 175.00,
    status: 'Pending',
    staff: 'Juan Reyes',
    created: '2024-01-15 09:30 AM',
    category: 'pending',
  },
  {
    id: 'ORD-2024-002',
    customer: 'John Dela Cruz',
    service: 'Wash & Press',
    weight: 5.0,
    total: 250.00,
    status: 'Washing',
    staff: 'Maria Lopez',
    created: '2024-01-15 08:15 AM',
    category: 'progress',
  },
  {
    id: 'ORD-2024-003',
    customer: 'Sofia Garcia',
    service: 'Heavy Laundry',
    weight: 8.0,
    total: 320.00,
    status: 'Drying',
    staff: 'Juan Reyes',
    created: '2024-01-15 07:45 AM',
    category: 'progress',
  },
  {
    id: 'ORD-2024-004',
    customer: 'Carlos Martinez',
    service: 'Wash & Fold',
    weight: 2.5,
    total: 126.00,
    status: 'Completed',
    staff: 'Linda Torres',
    created: '2024-01-14 04:30 PM',
    category: 'ready',
  },
  {
    id: 'ORD-2024-005',
    customer: 'Ana Rodriguez',
    service: 'Wash & Press',
    weight: 4.0,
    total: 200.00,
    status: 'Delivered',
    staff: 'Maria Lopez',
    created: '2024-01-14 02:15 PM',
    category: 'delivered',
  },
  {
    id: 'ORD-2024-006',
    customer: 'Miguel Ramos',
    service: 'Heavy Laundry',
    weight: 6.5,
    total: 260.00,
    status: 'Pending',
    staff: null,
    created: '2024-01-15 10:00 AM',
    category: 'pending',
  },
  {
    id: 'ORD-2024-007',
    customer: 'Elena Cruz',
    service: 'Wash & Fold',
    weight: 3.0,
    total: 150.00,
    status: 'Washing',
    staff: 'Juan Reyes',
    created: '2024-01-15 06:20 AM',
    category: 'progress',
  },
  {
    id: 'ORD-2024-008',
    customer: 'Ricardo Santos',
    service: 'Wash & Press',
    weight: 4.5,
    total: 225.00,
    status: 'Completed',
    staff: 'Linda Torres',
    created: '2024-01-14 03:45 PM',
    category: 'ready',
  },
  {
    id: 'ORD-2024-009',
    customer: 'Patricia Flores',
    service: 'Heavy Laundry',
    weight: 7.0,
    total: 280.00,
    status: 'Delivered',
    staff: 'Maria Lopez',
    created: '2024-01-14 01:30 PM',
    category: 'delivered',
  },
  {
    id: 'ORD-2024-010',
    customer: 'David Reyes',
    service: 'Wash & Fold',
    weight: 3.8,
    total: 190.00,
    status: 'Pending',
    staff: null,
    created: '2024-01-15 10:30 AM',
    category: 'pending',
  },
  {
    id: 'ORD-2024-011',
    customer: 'Carmen Diaz',
    service: 'Wash & Press',
    weight: 5.5,
    total: 275.00,
    status: 'Drying',
    staff: 'Juan Reyes',
    created: '2024-01-15 05:50 AM',
    category: 'progress',
  },
  {
    id: 'ORD-2024-012',
    customer: 'Luis Morales',
    service: 'Heavy Laundry',
    weight: 6.0,
    total: 240.00,
    status: 'Washing',
    staff: 'Linda Torres',
    created: '2024-01-15 07:10 AM',
    category: 'progress',
  },
  {
    id: 'ORD-2024-013',
    customer: 'Isabel Fernandez',
    service: 'Wash & Fold',
    weight: 2.8,
    total: 140.00,
    status: 'Completed',
    staff: 'Maria Lopez',
    created: '2024-01-14 05:00 PM',
    category: 'ready',
  },
  {
    id: 'ORD-2024-014',
    customer: 'Roberto Castillo',
    service: 'Wash & Press',
    weight: 4.2,
    total: 210.00,
    status: 'Completed',
    staff: 'Juan Reyes',
    created: '2024-01-14 04:15 PM',
    category: 'ready',
  },
  {
    id: 'ORD-2024-015',
    customer: 'Gloria Mendez',
    service: 'Heavy Laundry',
    weight: 7.5,
    total: 300.00,
    status: 'Delivered',
    staff: 'Linda Torres',
    created: '2024-01-14 11:45 AM',
    category: 'delivered',
  },
  {
    id: 'ORD-2024-016',
    customer: 'Francisco Ruiz',
    service: 'Wash & Fold',
    weight: 3.2,
    total: 160.00,
    status: 'Pending',
    staff: null,
    created: '2024-01-15 11:00 AM',
    category: 'pending',
  },
  {
    id: 'ORD-2024-017',
    customer: 'Beatriz Gomez',
    service: 'Wash & Press',
    weight: 5.2,
    total: 260.00,
    status: 'Washing',
    staff: 'Maria Lopez',
    created: '2024-01-15 06:40 AM',
    category: 'progress',
  },
  {
    id: 'ORD-2024-018',
    customer: 'Alberto Nunez',
    service: 'Heavy Laundry',
    weight: 6.8,
    total: 272.00,
    status: 'Drying',
    staff: 'Juan Reyes',
    created: '2024-01-15 05:30 AM',
    category: 'progress',
  },
  {
    id: 'ORD-2024-019',
    customer: 'Teresa Jimenez',
    service: 'Wash & Fold',
    weight: 2.9,
    total: 145.00,
    status: 'Completed',
    staff: 'Linda Torres',
    created: '2024-01-14 03:20 PM',
    category: 'ready',
  },
  {
    id: 'ORD-2024-020',
    customer: 'Manuel Ortiz',
    service: 'Wash & Press',
    weight: 4.8,
    total: 240.00,
    status: 'Drying',
    staff: 'Maria Lopez',
    created: '2024-01-15 06:00 AM',
    category: 'progress',
  },
  {
    id: 'ORD-2024-021',
    customer: 'Lucia Herrera',
    service: 'Heavy Laundry',
    weight: 7.8,
    total: 312.00,
    status: 'Delivered',
    staff: 'Juan Reyes',
    created: '2024-01-14 10:30 AM',
    category: 'delivered',
  },
  {
    id: 'ORD-2024-022',
    customer: 'Antonio Vargas',
    service: 'Wash & Fold',
    weight: 3.3,
    total: 165.00,
    status: 'Completed',
    staff: 'Linda Torres',
    created: '2024-01-14 02:45 PM',
    category: 'ready',
  },
  {
    id: 'ORD-2024-023',
    customer: 'Rosa Medina',
    service: 'Wash & Press',
    weight: 4.7,
    total: 235.00,
    status: 'Pending',
    staff: null,
    created: '2024-01-15 11:15 AM',
    category: 'pending',
  },
];

export default function QueueUpdated() {
  const [activeCard, setActiveCard] = useState('all');

  // Count by category
  const counts = {
    all: MOCK_ORDERS.length,
    pending: MOCK_ORDERS.filter(o => o.category === 'pending').length,
    progress: MOCK_ORDERS.filter(o => o.category === 'progress').length,
    ready: MOCK_ORDERS.filter(o => o.category === 'ready').length,
    delivered: MOCK_ORDERS.filter(o => o.category === 'delivered').length,
  };

  // Summary cards config
  const summaryCards = [
    { id: 'all', label: 'All Orders', value: counts.all },
    { id: 'pending', label: 'Pending', value: counts.pending },
    { id: 'progress', label: 'In Progress', value: counts.progress },
    { id: 'ready', label: 'Ready', value: counts.ready },
    { id: 'delivered', label: 'Delivered', value: counts.delivered },
  ];

  const accentColors = {
    all: '#2B7F8A',
    pending: '#C58B2A',
    progress: '#0F5C66',
    ready: '#8B5CF6',
    delivered: '#1E7E62',
  };

  // Filter orders based on active card
  const filteredOrders = activeCard === 'all' 
    ? MOCK_ORDERS 
    : MOCK_ORDERS.filter(order => order.category === activeCard);

  // Table columns
  const columns = [
    {
      key: 'id',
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
      key: 'service',
      header: 'Service',
    },
    {
      key: 'weight',
      header: 'Weight',
      align: 'right',
      numeric: true,
      render: (value) => `${value.toFixed(1)} kg`,
    },
    {
      key: 'total',
      header: 'Total',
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
      key: 'staff',
      header: 'Staff',
      render: (value) => (
        <span style={{ color: value ? colors.text : colors.textMuted }}>
          {value || '—'}
        </span>
      ),
    },
    {
      key: 'created',
      header: 'Created',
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
            icon={<Eye size={14} strokeWidth={1.5} />}
            onClick={(e) => {
              e.stopPropagation();
              console.log('View order:', row.id);
            }}
          >
            View
          </TableButton>
        </div>
      ),
    },
  ];

  const handleExport = () => {
    console.log('Exporting orders...');
  };

  const handleCardClick = (cardId) => {
    setActiveCard(cardId);
  };

  return (
    <AdminLayout unreadCount={3}>
      <PageHeader
        title="Order Queue"
        subtitle="View and manage all orders"
        actionLabel="Export Orders"
        actionIcon={FileDown}
        onAction={handleExport}
      />

      <SummaryCards
        cards={summaryCards}
        activeCard={activeCard}
        onCardClick={handleCardClick}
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
            data={filteredOrders}
            onRowClick={(row) => console.log('Row clicked:', row.id)}
          />
        </div>
      </div>
    </AdminLayout>
  );
}
