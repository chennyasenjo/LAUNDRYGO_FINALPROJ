import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CustomerLayout from '../../components/CustomerLayout.jsx';
import { useStore } from '../admin/AdminUI.jsx';
import { getOrders } from '../../services/adminService.js';
import { getCurrentCustomer } from '../../services/authService.js';

const isComplete = order => ['Released', 'Rejected'].includes(order.status);
const statusClass = status => ({
  'Pending Approval': 'bg-amber-50 text-amber-700',
  Received: 'bg-blue-50 text-blue-700',
  Weighed: 'bg-blue-50 text-blue-700',
  Paid: 'bg-emerald-50 text-emerald-700',
  Washing: 'bg-cyan-50 text-cyan-700',
  Drying: 'bg-cyan-50 text-cyan-700',
  Folding: 'bg-cyan-50 text-cyan-700',
  'Ready for Pickup': 'bg-violet-50 text-violet-700',
  Released: 'bg-emerald-50 text-emerald-700',
  Rejected: 'bg-rose-50 text-rose-700',
}[status] || 'bg-slate-100 text-slate-700');

export default function MyOrdersNew() {
  const navigate = useNavigate();
  const allOrders = useStore(getOrders);
  const [customer, setCustomer] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    let active = true;
    getCurrentCustomer().then(account => { if (active) setCustomer(account); });
    return () => { active = false; };
  }, []);

  const orders = useMemo(() => {
    if (!customer) return [];
    return allOrders.filter(order =>
      order.customerId
        ? order.customerId === customer.id
        : (customer.phone && order.phone === customer.phone) || order.customer === customer.name,
    ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [allOrders, customer]);
  const activeOrders = orders.filter(order => !isComplete(order));
  const completedOrders = orders.filter(isComplete);
  const shown = activeTab === 'active' ? activeOrders : activeTab === 'completed' ? completedOrders : orders;

  return (
    <CustomerLayout>
      <header className="bg-gradient-to-br from-[#1E9FB4] to-[#178CA0] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-8 sm:px-6 md:py-10 lg:px-8">
          <div><h1 className="my-0 text-xl font-bold text-white md:text-2xl">My orders</h1><p className="mt-1 text-xs text-white/85">{activeOrders.length} active, {completedOrders.length} completed</p></div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="customer-orders-tabs mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter orders">
          {[['all', `All (${orders.length})`], ['active', `Active (${activeOrders.length})`], ['completed', `Completed (${completedOrders.length})`]].map(([key, label]) => (
            <button
              type="button"
              aria-pressed={activeTab === key}
              key={key}
              onClick={() => setActiveTab(key)}
              className={`customer-orders-tab border px-4 py-2 text-sm font-semibold ${activeTab === key ? 'border-[#0E7490] bg-[#0E7490] text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-[#F0F9FA]'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {!customer ? <div className="rounded-xl border bg-white p-12 text-center text-slate-600">Loading your orders…</div>
          : shown.length ? <div className="ptbl-wrap customer-orders-table-wrap bg-white">
            <div className="hidden overflow-x-auto lg:block"><table className="ptbl-table">
              <thead><tr className="text-left text-xs text-white"><th className="px-6 py-3">Order</th><th className="px-6 py-3">Service</th><th className="px-6 py-3">Weight</th><th className="px-6 py-3">Status</th><th className="px-6 py-3 text-right">Total</th><th className="px-6 py-3 text-right">Action</th></tr></thead>
              <tbody>{shown.map(order => <tr key={order.id} className="border-b last:border-0">
                <td className="px-6 py-4"><b>#{order.id}</b><small className="mt-1 block text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</small></td>
                <td className="px-6 py-4">{order.service}</td>
                <td className="px-6 py-4">{order.weight ? `${order.weight} kg` : `~${order.estWeight || '—'} kg`}</td>
                <td className="px-6 py-4"><span className={`ptbl-order-status rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(order.status)}`}>{order.status}</span></td>
                <td className="px-6 py-4 text-right">₱{Number(order.total || 0).toFixed(2)}</td>
                <td className="px-6 py-4 text-right"><button type="button" className="font-semibold text-[#0E7490]" onClick={() => navigate(`/orders/${encodeURIComponent(order.id)}`)}>Track order</button></td>
              </tr>)}</tbody>
            </table></div>
            <div className="divide-y divide-slate-100 lg:hidden">{shown.map(order => <button type="button" key={order.id} onClick={() => navigate(`/orders/${encodeURIComponent(order.id)}`)} className="block w-full p-4 text-left">
              <div className="flex items-start justify-between gap-3"><span><b>#{order.id}</b><small className="mt-1 block text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</small></span><b>₱{Number(order.total || 0).toFixed(2)}</b></div>
              <p className="my-2 text-sm text-slate-700">{order.service} · {order.weight ? `${order.weight} kg` : `~${order.estWeight || '—'} kg`}</p>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(order.status)}`}>{order.status}</span>
            </button>)}</div>
          </div> : <div className="rounded-xl border border-[#D5EEF1] bg-white p-12 text-center shadow-sm"><h2 className="text-lg font-semibold">{activeTab === 'completed' ? 'No completed orders' : activeTab === 'active' ? 'No active orders' : 'No orders yet'}</h2><p className="my-3 text-sm text-slate-600">Your bookings will appear here and update automatically.</p><button type="button" className="rounded-lg bg-[#0E7490] px-5 py-2.5 text-sm font-semibold text-white" onClick={() => navigate('/book')}>Book a service</button></div>}
      </main>
    </CustomerLayout>
  );
}
