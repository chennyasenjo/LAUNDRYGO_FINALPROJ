import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import AdminLayout from '../../components/AdminLayout';
import PageHeader from '../../components/shared/PageHeader';
import Table, { TableButton } from '../../components/shared/Table';
import StatusTag from '../../components/shared/StatusTag';
import { colors, typography } from '../../theme/tokens';

/**
 * Services & Prices Page - Restyled Admin Portal
 * 
 * Full-width teal header with service configuration table.
 * No summary cards. Ghost icon button for delete action.
 */

// Sample service data
const MOCK_SERVICES = [
  {
    id: 'SVC-001',
    service: 'Wash & Fold',
    unit: 'per kg',
    price: 35.00,
    status: 'Active',
  },
  {
    id: 'SVC-002',
    service: 'Wash & Press',
    unit: 'per kg',
    price: 45.00,
    status: 'Active',
  },
  {
    id: 'SVC-003',
    service: 'Heavy Laundry',
    unit: 'per kg',
    price: 40.00,
    status: 'Active',
  },
  {
    id: 'SVC-004',
    service: 'Express Laundry',
    unit: 'per kg',
    price: 50.00,
    status: 'Active',
  },
  {
    id: 'SVC-005',
    service: 'Dry Cleaning',
    unit: 'per item',
    price: 80.00,
    status: 'Active',
  },
  {
    id: 'SVC-006',
    service: 'Comforter Wash',
    unit: 'per item',
    price: 120.00,
    status: 'Active',
  },
  {
    id: 'SVC-007',
    service: 'Shoe Cleaning',
    unit: 'per pair',
    price: 150.00,
    status: 'Inactive',
  },
  {
    id: 'SVC-008',
    service: 'Curtain Cleaning',
    unit: 'per m²',
    price: 200.00,
    status: 'Active',
  },
];

export default function ServicesPricesUpdated() {
  // Table columns
  const columns = [
    {
      key: 'service',
      header: 'Service',
      render: (value) => (
        <span style={{ fontWeight: typography.weight.medium }}>
          {value}
        </span>
      ),
    },
    {
      key: 'unit',
      header: 'Unit',
      render: (value) => (
        <span style={{ color: colors.textMuted }}>
          {value}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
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
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
          <TableButton
            variant="primary"
            onClick={(e) => {
              e.stopPropagation();
              console.log('Edit service:', row.id);
            }}
          >
            Edit
          </TableButton>
          <TableButton
            variant="ghost"
            icon={<PictureIcon name="trash" size={14} />}
            onClick={(e) => {
              e.stopPropagation();
              console.log('Delete service:', row.id);
            }}
            title="Delete"
          />
        </div>
      ),
    },
  ];

  const handleAddService = () => {
    console.log('Adding new service...');
  };

  return (
    <AdminLayout unreadCount={3}>
      <PageHeader
        title="Services & Prices"
        subtitle="Configure laundry services and pricing"
        actionLabel="Add Service"
        actionIcon={Plus}
        onAction={handleAddService}
      />

      <div style={{ padding: '24px' }}>
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
          }}
        >
          <Table
            columns={columns}
            data={MOCK_SERVICES}
            onRowClick={(row) => console.log('Row clicked:', row.id)}
          />
        </div>
      </div>
    </AdminLayout>
  );
}
