import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Check, ChevronRight } from "lucide-react";
import CustomerLayout from "../../components/CustomerLayout.jsx";

/* Sample order data */
const initialOrders = [
  {
    id: "LG-1001",
    date: "Sep 4, 2026",
    service: "Wash, dry & fold",
    weight: "~3 kg",
    weightEstimated: true,
    status: "Pending approval",
    statusType: "pending",
    total: "~₱135",
    totalEstimated: true,
    completed: false,
    verified: false,
  },
  {
    id: "LG-2001",
    date: "Sep 3, 2026",
    service: "Wash, dry & fold",
    weight: "6.2 kg",
    weightEstimated: false,
    status: "Washing",
    statusType: "washing",
    total: "₱310",
    totalEstimated: false,
    completed: false,
    verified: true,
  },
  {
    id: "LG-2002",
    date: "Sep 2, 2026",
    service: "Wash & dry",
    weight: "5.5 kg",
    weightEstimated: false,
    status: "Processing",
    statusType: "processing",
    total: "₱220",
    totalEstimated: false,
    completed: false,
    verified: true,
  },
  {
    id: "LG-2003",
    date: "Sep 1, 2026",
    service: "Wash & fold",
    weight: "4 kg",
    weightEstimated: false,
    status: "Ready for pickup",
    statusType: "ready",
    total: "₱180",
    totalEstimated: false,
    completed: false,
    verified: true,
    ready: true,
  },
  {
    id: "LG-1999",
    date: "Aug 28, 2026",
    service: "Wash & fold",
    weight: "3 kg",
    weightEstimated: false,
    status: "Completed",
    statusType: "completed",
    total: "₱150",
    totalEstimated: false,
    completed: true,
    verified: true,
  },
];

const statusConfig = {
  pending: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
  },
  washing: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    dot: "bg-blue-500",
  },
  processing: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    dot: "bg-blue-500",
  },
  ready: {
    bg: "bg-green-50",
    text: "text-green-700",
    dot: "bg-green-500",
  },
  completed: {
    bg: "bg-slate-100",
    text: "text-slate-600",
    dot: "bg-slate-400",
  },
};

export default function MyOrdersNew() {
  const navigate = useNavigate();
  const { state } = useLocation();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");

  // Load orders
  useEffect(() => {
    const timer = setTimeout(() => {
      setOrders(initialOrders);
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  // Filter orders by tab
  const filteredOrders = useMemo(() => {
    switch (activeTab) {
      case "active":
        return orders.filter((o) => !o.completed);
      case "completed":
        return orders.filter((o) => o.completed);
      default:
        return orders;
    }
  }, [orders, activeTab]);

  const activeCount = useMemo(() => orders.filter((o) => !o.completed).length, [orders]);
  const completedCount = useMemo(() => orders.filter((o) => o.completed).length, [orders]);

  const handleRowClick = (orderId) => {
    navigate(`/orders/${orderId}`);
  };

  const handleAction = (e, order) => {
    e.stopPropagation();
    if (order.ready) {
      // Pick up action
      console.log("Pick up order:", order.id);
    } else if (order.completed) {
      // View receipt
      console.log("View receipt:", order.id);
    } else {
      // Track order
      navigate(`/orders/${order.id}`);
    }
  };

  if (loading) {
    return (
      <CustomerLayout>
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-slate-600">Loading orders...</p>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      {/* Header */}
      <header className="bg-gradient-to-br from-[#1E9FB4] to-[#178CA0] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-8 sm:px-6 md:py-10 lg:px-8">
          <div>
            <h1 className="my-0 text-xl font-bold text-white md:text-2xl">
              My orders
            </h1>
            <p className="mt-1 text-xs text-white/85">
              {activeCount} active, {completedCount} completed
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
              activeTab === "all"
                ? "bg-[#0E7490] text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            All <span className="ml-1.5">({orders.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("active")}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
              activeTab === "active"
                ? "bg-[#0E7490] text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Active <span className="ml-1.5">({activeCount})</span>
          </button>
          <button
            onClick={() => setActiveTab("completed")}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
              activeTab === "completed"
                ? "bg-[#0E7490] text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Completed <span className="ml-1.5">({completedCount})</span>
          </button>
        </div>

        {/* Table Card */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#D5EEF1] shadow-sm p-16 text-center">
            <div className="max-w-sm mx-auto">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {activeTab === "active"
                  ? "No active orders"
                  : activeTab === "completed"
                  ? "No completed orders"
                  : "No orders yet"}
              </h3>
              <p className="text-sm text-slate-600 mb-6">
                {activeTab === "active"
                  ? "You don't have any active orders at the moment."
                  : activeTab === "completed"
                  ? "You haven't completed any orders yet."
                  : "Start by booking a laundry service."}
              </p>
              {activeTab !== "completed" && (
                <button
                  onClick={() => navigate("/services")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0E7490] hover:bg-[#0c6279] text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Book a service
                  <ChevronRight className="w-4 h-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-[#D5EEF1] shadow-sm overflow-hidden">
            {/* Table - Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#F0F9FA] border-b border-[#D5EEF1]">
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-slate-600">
                      Order
                    </th>
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-slate-600">
                      Service
                    </th>
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-slate-600">
                      Weight
                    </th>
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-slate-600">
                      Status
                    </th>
                    <th className="text-right px-6 py-3.5 text-xs font-semibold text-slate-600">
                      Total
                    </th>
                    <th className="text-right px-6 py-3.5 text-xs font-semibold text-slate-600">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order, index) => {
                    const statusStyle = statusConfig[order.statusType];
                    return (
                      <tr
                        key={order.id}
                        onClick={() => handleRowClick(order.id)}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-[#F7FCFD] cursor-pointer transition-colors h-16"
                      >
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              #{order.id}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">{order.date}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-slate-700">{order.service}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-slate-700">{order.weight}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusStyle.bg} ${statusStyle.text}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                              {order.status}
                            </span>
                            {order.verified && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-50 text-green-700 rounded text-xs font-medium">
                                <Check className="w-3 h-3" strokeWidth={2.5} />
                                Verified
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <p
                            className={`text-sm font-bold ${
                              order.totalEstimated ? "text-slate-500" : "text-slate-900"
                            }`}
                          >
                            {order.total}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {order.ready ? (
                            <button
                              onClick={(e) => handleAction(e, order)}
                              className="px-4 py-1.5 bg-[#0E7490] hover:bg-[#0c6279] text-white text-xs font-semibold rounded-lg transition-colors"
                            >
                              Pick up
                            </button>
                          ) : order.completed ? (
                            <button
                              onClick={(e) => handleAction(e, order)}
                              className="px-4 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg transition-colors"
                            >
                              View receipt
                            </button>
                          ) : (
                            <button
                              onClick={(e) => handleAction(e, order)}
                              className="px-4 py-1.5 border border-[#0E7490] text-[#0E7490] hover:bg-[#F0F9FA] text-xs font-semibold rounded-lg transition-colors"
                            >
                              Track order
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table - Mobile (Cards) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredOrders.map((order) => {
                const statusStyle = statusConfig[order.statusType];
                return (
                  <div
                    key={order.id}
                    onClick={() => handleRowClick(order.id)}
                    className="p-4 hover:bg-[#F7FCFD] cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          #{order.id}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{order.date}</p>
                        <p className="text-xs text-slate-600 mt-1">
                          {order.service} · {order.weight}
                        </p>
                      </div>
                      <p
                        className={`text-sm font-bold ${
                          order.totalEstimated ? "text-slate-500" : "text-slate-900"
                        }`}
                      >
                        {order.total}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusStyle.bg} ${statusStyle.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                          {order.status}
                        </span>
                        {order.verified && (
                          <Check className="w-4 h-4 text-green-600" strokeWidth={2.5} />
                        )}
                      </div>

                      {order.ready ? (
                        <button
                          onClick={(e) => handleAction(e, order)}
                          className="w-8 h-8 flex items-center justify-center bg-[#0E7490] hover:bg-[#0c6279] text-white rounded-lg transition-colors"
                          aria-label="Pick up"
                        >
                          <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
                        </button>
                      ) : order.completed ? (
                        <button
                          onClick={(e) => handleAction(e, order)}
                          className="w-8 h-8 flex items-center justify-center border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors"
                          aria-label="View receipt"
                        >
                          <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
                        </button>
                      ) : (
                        <button
                          onClick={(e) => handleAction(e, order)}
                          className="w-8 h-8 flex items-center justify-center border border-[#0E7490] text-[#0E7490] hover:bg-[#F0F9FA] rounded-lg transition-colors"
                          aria-label="Track order"
                        >
                          <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50">
              <p className="text-xs text-slate-600">
                Showing {filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        )}
      </main>
    </CustomerLayout>
  );
}
