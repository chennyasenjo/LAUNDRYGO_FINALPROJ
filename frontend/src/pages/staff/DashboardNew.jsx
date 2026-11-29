import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  Clock, 
  Package, 
  CheckCircle,
  Plus,
  QrCode,
  AlertCircle
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { KPICard, Card, Table, StatusTag, Button } from '../../components/shared';
import { colors, typography, spacing } from '../../theme/tokens';

/**
 * Staff Dashboard (New Design)
 * 
 * Top row: 4 slim KPI cards (Orders Today, In Progress, Ready, Pickups Due)
 * Below: 8/4 columns with line chart + needs attention list
 * Bottom: Recent orders table
 */

export default function DashboardNew({ 
  orders = [], 
  go, 
  setSelected, 
  openWalkIn, 
  notifications = [] 
}) {
  const today = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === today);
  const pending = orders.filter(o => o.status === 'Pending Approval').length;
  const ready = orders.filter(o => o.status === 'Ready for Pickup').length;
  const inProgress = orders.filter(o => 
    ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding'].includes(o.status)
  ).length;
  
  // Mock chart data (replace with real data aggregation)
  const chartData = [
    { day: 'Mon', orders: 8 },
    { day: 'Tue', orders: 12 },
    { day: 'Wed', orders: 10 },
    { day: 'Thu', orders: 15 },
    { day: 'Fri', orders: 18 },
    { day: 'Sat', orders: 22 },
    { day: 'Sun', orders: 14 },
  ];
  
  // Needs attention
  const needsAttention = [
    ...orders.filter(o => o.status === 'Pending Approval'),
    ...orders.filter(o => o.status === 'Ready for Pickup'),
  ].slice(0, 5);
  
  // Recent orders
  const recentOrders = orders.slice(0, 5);
  
  const tableColumns = [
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
  ];
  
  return (
    <div style={{ padding: '16px 24px 24px 24px' }}>
      {/* Page Header - Reduced top padding */}
      <div style={{ marginBottom: '16px' }}>
        <h1 
          style={{
            fontSize: '18px',
            fontWeight: typography.weight.semibold,
            letterSpacing: typography.letterSpacing.tight,
            color: colors.text,
            marginBottom: '0px',
          }}
        >
          Staff Dashboard
        </h1>
        <p style={{ fontSize: '12px', color: '#5A6F73', marginTop: '0px' }}>
          Overview of shop operations
        </p>
      </div>
      
      {/* KPI Cards with 2px top border */}
      <div 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
        style={{ gap: `${spacing.cardGap}px`, marginBottom: '24px' }}
      >
        {[
          { label: 'Orders Today', value: todayOrders.length, delta: 8.3 },
          { label: 'In Progress', value: inProgress, delta: -2.1 },
          { label: 'Ready for Pickup', value: ready, delta: 12.5 },
          { label: 'Pickups Due', value: ready },
        ].map((kpi, idx) => (
          <div
            key={idx}
            style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderTop: '2px solid #0F5C66',
              padding: `${spacing.cardPadding}px`,
              borderRadius: 0,
            }}
          >
            <div style={{ fontSize: typography.size.label, fontWeight: typography.weight.normal, color: colors.textMuted, marginBottom: '8px' }}>
              {kpi.label}
            </div>
            <div className="flex items-baseline gap-2">
              <div style={{ fontSize: typography.size.kpi, fontWeight: typography.weight.semibold, color: colors.text, fontVariantNumeric: 'tabular-nums' }}>
                {kpi.value}
              </div>
              {kpi.delta != null && (
                <div
                  style={{
                    padding: '2px 6px',
                    backgroundColor: kpi.delta > 0 ? '#E6F4EE' : '#FDECEA',
                    color: kpi.delta > 0 ? '#1E7E62' : '#B42318',
                    fontSize: typography.size.label,
                    fontWeight: typography.weight.medium,
                    borderRadius: 0,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {kpi.delta > 0 ? '+' : ''}{kpi.delta.toFixed(1)}%
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {/* Chart + Needs Attention */}
      <div 
        className="grid grid-cols-1 lg:grid-cols-3"
        style={{ gap: `${spacing.cardGap}px`, marginBottom: '24px' }}
      >
        {/* Chart - 2 columns */}
        <div className="lg:col-span-2">
          <div
            style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: 0,
            }}
          >
            <div
              style={{
                padding: '16px',
                borderBottom: '1px solid #E8F0F1',
                fontSize: '14px',
                fontWeight: typography.weight.medium,
                color: colors.text,
              }}
            >
              Orders This Week
            </div>
            <div style={{ padding: '16px' }}>
              <div style={{ height: '240px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      stroke={colors.border}
                      vertical={false}
                    />
                    <XAxis 
                      dataKey="day"
                      stroke={colors.textMuted}
                      style={{ 
                        fontSize: typography.size.label,
                        fontFamily: typography.fontFamily,
                      }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke={colors.textMuted}
                      style={{ 
                        fontSize: typography.size.label,
                        fontFamily: typography.fontFamily,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: colors.cardBg,
                        border: `1px solid ${colors.border}`,
                        borderRadius: 0,
                        fontSize: typography.size.label,
                      }}
                      formatter={(value) => [value, 'Orders']}
                    />
                    <Line 
                      type="monotone"
                      dataKey="orders"
                      stroke={colors.primary}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      animationDuration={800}
                      animationEasing="ease-out"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
        
        {/* Needs Attention - 1 column */}
        <div>
          <div
            style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: 0,
            }}
          >
            <div
              style={{
                padding: '16px',
                borderBottom: '1px solid #E8F0F1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ fontSize: '14px', fontWeight: typography.weight.medium, color: colors.text }}>
                Needs Attention
              </div>
              <button
                onClick={() => go('orders')}
                style={{
                  color: colors.primary,
                  fontSize: typography.size.base,
                  fontWeight: typography.weight.medium,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                View all →
              </button>
            </div>
            <div style={{ padding: '16px' }}>
              {needsAttention.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '32px 16px',
                    color: colors.textMuted,
                    fontSize: typography.size.base,
                  }}
                >
                  <CheckCircle size={32} strokeWidth={1.5} style={{ margin: '0 auto 8px', color: colors.status.completed.text }} />
                  <p>No orders need attention</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {needsAttention.map((order) => (
                    <button
                      key={order.id}
                      onClick={() => setSelected(order)}
                      className="w-full flex items-center gap-3 p-2 transition-colors duration-150"
                      style={{
                        border: `1px solid ${colors.border}`,
                        borderRadius: 0,
                        backgroundColor: colors.cardBg,
                        textAlign: 'left',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = colors.primary;
                        e.currentTarget.style.backgroundColor = colors.primaryTint;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = colors.border;
                        e.currentTarget.style.backgroundColor = colors.cardBg;
                      }}
                    >
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          backgroundColor: colors.primaryTint,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Package size={16} strokeWidth={1.5} style={{ color: colors.primary }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div
                          style={{
                            fontSize: typography.size.base,
                            fontWeight: typography.weight.medium,
                            color: colors.text,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          #{order.id}
                        </div>
                        <div
                          style={{
                            fontSize: typography.size.label,
                            color: colors.textMuted,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {order.customer} · {order.service}
                        </div>
                      </div>
                      <StatusTag status={order.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Quick Actions */}
      <div 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
        style={{ gap: `${spacing.cardGap}px`, marginBottom: '24px' }}
      >
        <Card>
          <button
            onClick={openWalkIn}
            className="w-full flex items-center gap-3 p-2 transition-colors duration-150"
            style={{
              textAlign: 'left',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                backgroundColor: colors.primaryTint,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Plus size={20} strokeWidth={1.5} style={{ color: colors.primary }} />
            </div>
            <div>
              <div
                style={{
                  fontSize: typography.size.base,
                  fontWeight: typography.weight.medium,
                  color: colors.text,
                }}
              >
                New Walk-in Order
              </div>
              <div
                style={{
                  fontSize: typography.size.label,
                  color: colors.textMuted,
                }}
              >
                Create a counter order
              </div>
            </div>
          </button>
        </Card>
        
        <Card>
          <button
            onClick={() => go('pickup')}
            className="w-full flex items-center gap-3 p-2 transition-colors duration-150"
            style={{
              textAlign: 'left',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                backgroundColor: colors.primaryTint,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <QrCode size={20} strokeWidth={1.5} style={{ color: colors.primary }} />
            </div>
            <div>
              <div
                style={{
                  fontSize: typography.size.base,
                  fontWeight: typography.weight.medium,
                  color: colors.text,
                }}
              >
                Scan Pickup QR
              </div>
              <div
                style={{
                  fontSize: typography.size.label,
                  color: colors.textMuted,
                }}
              >
                Validate and release
              </div>
            </div>
          </button>
        </Card>
      </div>
      
      {/* Recent Orders Table */}
      <div style={{ marginBottom: '24px' }}>
        <div
          style={{
            marginBottom: '8px',
            fontSize: '14px',
            fontWeight: typography.weight.medium,
            color: colors.text,
          }}
        >
          Recent Orders
        </div>
        <Table 
          columns={tableColumns}
          data={recentOrders}
          onRowClick={(row) => setSelected(row)}
        />
      </div>
    </div>
  );
}
