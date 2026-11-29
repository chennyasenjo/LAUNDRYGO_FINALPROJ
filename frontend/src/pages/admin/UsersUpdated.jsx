import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import PageHeader from '../../components/shared/PageHeader';
import SummaryCards from '../../components/shared/SummaryCards';
import Table, { TableButton } from '../../components/shared/Table';
import StatusTag from '../../components/shared/StatusTag';
import { colors, typography } from '../../theme/tokens';

/**
 * Users Page - Restyled Admin Portal
 * 
 * Full-width teal header with user management,
 * avatar initials, and role-based tags.
 */

// Sample user data
const MOCK_USERS = [
  {
    id: 'USR-001',
    name: 'Juan Reyes',
    email: 'juan.reyes@laundrygo.ph',
    role: 'Owner',
    status: 'Active',
    lastActive: '2024-01-15 11:30 AM',
  },
  {
    id: 'USR-002',
    name: 'Maria Lopez',
    email: 'maria.lopez@laundrygo.ph',
    role: 'Staff',
    status: 'Active',
    lastActive: '2024-01-15 11:15 AM',
  },
  {
    id: 'USR-003',
    name: 'Linda Torres',
    email: 'linda.torres@laundrygo.ph',
    role: 'Staff',
    status: 'Active',
    lastActive: '2024-01-15 10:45 AM',
  },
  {
    id: 'USR-004',
    name: 'Roberto Cruz',
    email: 'roberto.cruz@laundrygo.ph',
    role: 'Staff',
    status: 'Active',
    lastActive: '2024-01-15 09:20 AM',
  },
  {
    id: 'USR-005',
    name: 'Carmen Diaz',
    email: 'carmen.diaz@laundrygo.ph',
    role: 'Staff',
    status: 'Inactive',
    lastActive: '2024-01-10 03:15 PM',
  },
  {
    id: 'USR-006',
    name: 'Maria Santos',
    email: 'maria.santos@gmail.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-15 09:35 AM',
  },
  {
    id: 'USR-007',
    name: 'John Dela Cruz',
    email: 'john.delacruz@yahoo.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-15 08:25 AM',
  },
  {
    id: 'USR-008',
    name: 'Sofia Garcia',
    email: 'sofia.garcia@gmail.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-15 07:55 AM',
  },
  {
    id: 'USR-009',
    name: 'Carlos Martinez',
    email: 'carlos.martinez@outlook.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-14 04:40 PM',
  },
  {
    id: 'USR-010',
    name: 'Ana Rodriguez',
    email: 'ana.rodriguez@gmail.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-14 02:25 PM',
  },
  {
    id: 'USR-011',
    name: 'Miguel Ramos',
    email: 'miguel.ramos@yahoo.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-15 10:10 AM',
  },
  {
    id: 'USR-012',
    name: 'Elena Cruz',
    email: 'elena.cruz@gmail.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-15 06:30 AM',
  },
  {
    id: 'USR-013',
    name: 'Ricardo Santos',
    email: 'ricardo.santos@outlook.com',
    role: 'Customer',
    status: 'Inactive',
    lastActive: '2024-01-10 11:20 AM',
  },
  {
    id: 'USR-014',
    name: 'Patricia Flores',
    email: 'patricia.flores@gmail.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-14 01:40 PM',
  },
  {
    id: 'USR-015',
    name: 'David Reyes',
    email: 'david.reyes@yahoo.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-15 10:40 AM',
  },
  {
    id: 'USR-016',
    name: 'Luis Morales',
    email: 'luis.morales@gmail.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-15 07:20 AM',
  },
  {
    id: 'USR-017',
    name: 'Isabel Fernandez',
    email: 'isabel.fernandez@outlook.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-14 05:10 PM',
  },
  {
    id: 'USR-018',
    name: 'Roberto Castillo',
    email: 'roberto.castillo@gmail.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-14 04:25 PM',
  },
  {
    id: 'USR-019',
    name: 'Gloria Mendez',
    email: 'gloria.mendez@yahoo.com',
    role: 'Customer',
    status: 'Inactive',
    lastActive: '2024-01-08 02:30 PM',
  },
  {
    id: 'USR-020',
    name: 'Francisco Ruiz',
    email: 'francisco.ruiz@gmail.com',
    role: 'Customer',
    status: 'Active',
    lastActive: '2024-01-15 11:05 AM',
  },
];

export default function UsersUpdated() {
  const [activeCard, setActiveCard] = useState('total');

  // Count by category
  const counts = {
    total: MOCK_USERS.length,
    staff: MOCK_USERS.filter(u => u.role === 'Staff' || u.role === 'Owner').length,
    customers: MOCK_USERS.filter(u => u.role === 'Customer').length,
    inactive: MOCK_USERS.filter(u => u.status === 'Inactive').length,
  };

  // Summary cards config
  const summaryCards = [
    { id: 'total', label: 'Total', value: counts.total },
    { id: 'staff', label: 'Staff', value: counts.staff },
    { id: 'customers', label: 'Customers', value: counts.customers },
    { id: 'inactive', label: 'Inactive', value: counts.inactive },
  ];

  const accentColors = {
    total: '#2B7F8A',
    staff: '#0F5C66',
    customers: '#8CC3C9',
    inactive: '#5A6F73',
  };

  // Filter users based on active card
  const filteredUsers = (() => {
    switch (activeCard) {
      case 'staff':
        return MOCK_USERS.filter(u => u.role === 'Staff' || u.role === 'Owner');
      case 'customers':
        return MOCK_USERS.filter(u => u.role === 'Customer');
      case 'inactive':
        return MOCK_USERS.filter(u => u.status === 'Inactive');
      default:
        return MOCK_USERS;
    }
  })();

  // Helper to get initials from name
  const getInitials = (name) => {
    const parts = name.split(' ');
    return parts.length >= 2 
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.substring(0, 2).toUpperCase();
  };

  // Helper to get avatar color based on name
  const getAvatarColor = (name) => {
    const colors = ['#2B7F8A', '#0F5C66', '#1E7E62', '#5A6F73', '#8B5CF6'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  // Table columns
  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: 0,
              backgroundColor: getAvatarColor(value),
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '10px',
              fontWeight: typography.weight.semibold,
              flexShrink: 0,
            }}
          >
            {getInitials(value)}
          </div>
          <span style={{ fontWeight: typography.weight.medium }}>{value}</span>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (value) => (
        <span style={{ color: colors.textMuted, fontSize: typography.size.base }}>
          {value}
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => {
        const roleColors = {
          Owner: { bg: '#0F5C66', text: '#FFFFFF' },
          Staff: { bg: '#2B7F8A', text: '#FFFFFF' },
          Customer: { bg: '#E3F1F3', text: '#0F5C66' },
        };
        const style = roleColors[value] || roleColors.Customer;
        
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: '22px',
              padding: '0 8px',
              backgroundColor: style.bg,
              color: style.text,
              fontSize: typography.size.label,
              fontWeight: typography.weight.medium,
              borderRadius: 0,
            }}
          >
            {value}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <StatusTag status={value} showDot />,
    },
    {
      key: 'lastActive',
      header: 'Last Active',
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
              console.log('Edit user:', row.id);
            }}
          >
            Edit
          </TableButton>
        </div>
      ),
    },
  ];

  const handleAddUser = () => {
    console.log('Adding new user...');
  };

  const handleCardClick = (cardId) => {
    setActiveCard(cardId);
  };

  return (
    <AdminLayout unreadCount={3}>
      <PageHeader
        title="Users"
        subtitle="Manage staff and customer accounts"
        actionLabel="Add User"
        actionIcon={UserPlus}
        onAction={handleAddUser}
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
            data={filteredUsers}
            onRowClick={(row) => console.log('Row clicked:', row.id)}
          />
        </div>
      </div>
    </AdminLayout>
  );
}
