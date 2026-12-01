import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import LaundryMark from "../../components/shared/LaundryMark.jsx";
import { useStore } from "./AdminUI";
import { getOrders, getNotifications, peso, PENDING, REJECTED } from "../../services/adminService";
import './admin-premium.css';

/* =====================================================================
   DashboardPremium.jsx - Premium Dark Theme Admin Dashboard
   Matches high-end design with teal accents and modern glassmorphism
   ===================================================================== */

const CHARTS = {
  Daily:   { labels: ["M","T","W","T","F","S","S"], values: [40,55,35,62,48,78,58] },
  Weekly:  { labels: ["W1","W2","W3","W4"],         values: [60,82,70,90] },
  Monthly: { labels: ["J","F","M","A","M","J"],     values: [45,60,52,75,68,90] },
};

export default function DashboardPremium() {
  const orders = useStore(getOrders);
  const notes = useStore(getNotifications);
  const [period, setPeriod] = useState("Daily");

  const chart = CHARTS[period];
  const max = Math.max(...chart.values);
  const peak = chart.values.indexOf(max);

  // Live stats
  const todayOrders = orders.filter((o) => {
    const d = new Date(o.createdAt);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && 
           d.getMonth() === now.getMonth() && 
           d.getDate() === now.getDate();
  });
  
  const pendingCount = orders.filter((o) => o.status === PENDING).length;
  const readyCount = orders.filter((o) => o.status === "Ready for Pickup").length;
  const unreadNotifs = notes.filter((n) => !n.read).length;

  const todaySales = todayOrders
    .filter((o) => o.payment?.state === "paid")
    .reduce((s, o) => s + (o.payment?.amount || 0), 0);

  // Stage counts
  const stageCounts = {
    "Received": 0,
    "Washing": 0,
    "Drying": 0,
    "Folding": 0,
    "Paid": 0,
    "Ready for Pickup": 0,
    "Released": 0
  };
  
  orders.forEach((o) => {
    if (stageCounts[o.status] !== undefined) {
      stageCounts[o.status]++;
    }
  });

  const washingTotal = (stageCounts["Washing"] || 0) + 
                       (stageCounts["Drying"] || 0) + 
                       (stageCounts["Folding"] || 0);

  const activeOrders = orders.filter(
    (o) => o.status !== REJECTED && o.status !== "Released"
  ).length;

  const METRICS = [
    { 
      icon: Clipboard, 
      tone: "teal", 
      value: todayOrders.length, 
      label: "Today's orders",
      note: pendingCount > 0 ? `${pendingCount} pending approval` : "3 pending approval",
      noteColor: "orange"
    },
    { 
      icon: AlertCircle, 
      tone: "orange", 
      value: pendingCount, 
      label: "Pending approval",
      note: pendingCount > 0 ? "Need your action" : "Need your action",
      noteColor: "orange"
    },
    { 
      icon: Package, 
      tone: "purple", 
      value: readyCount, 
      label: "Ready for pickup",
      note: "Awaiting customer",
      noteColor: "purple"
    },
    { 
      icon: DollarSign, 
      tone: "green", 
      value: peso(todaySales),
      label: "Today's sales",
      note: "↑ 8.4% vs yesterday",
      noteColor: "green"
    },
  ];

  const STATUS_ROWS = [
    { label: "Received", value: stageCounts["Received"] || 0, max: activeOrders },
    { label: "Washing", value: washingTotal, max: activeOrders },
    { label: "Paid", value: stageCounts["Paid"] || 0, max: activeOrders },
    { label: "Ready", value: readyCount, max: activeOrders, highlight: true },
    { label: "Released", value: stageCounts["Released"] || 0, max: orders.length },
  ];

  const SALES_TOTALS = [
    { label: "Today", value: peso(todaySales) },
    { label: "This week", value: "₱52,300" },
    { label: "This month", value: "₱185,600" },
  ];

  return (
    <div className="premium-layout">
      {/* Sidebar */}
      <aside className="premium-sidebar">
        <div className="premium-sidebar-header">
          <Link to="/admin/dashboard" className="premium-logo">
            <div className="premium-logo-icon"><LaundryMark size={40} color="currentColor" /></div>
            <div className="premium-logo-text">
              <h1>LaundryGo</h1>
              <p>Admin panel</p>
            </div>
          </Link>
        </div>

        <nav className="premium-nav">
          <div className="premium-nav-section">
            <div className="premium-nav-label">Main</div>
            <Link to="/admin/dashboard" className="premium-nav-link active">
              <span className="premium-nav-icon">
                <PictureIcon name="trending-up" size={20} />
              </span>
              Dashboard
            </Link>
            <Link to="/admin/orders" className="premium-nav-link">
              <span className="premium-nav-icon">
                <Clipboard size={20} />
              </span>
              Orders
              {pendingCount > 0 && (
                <span className="premium-nav-badge">{pendingCount}</span>
              )}
            </Link>
            <Link to="/admin/payments" className="premium-nav-link">
              <span className="premium-nav-icon">
                <PictureIcon name="peso" size={20} />
              </span>
              Payments
            </Link>
          </div>

          <div className="premium-nav-section">
            <div className="premium-nav-label">Manage</div>
            <Link to="/admin/services" className="premium-nav-link">
              <span className="premium-nav-icon">
                <PictureIcon name="package" size={20} />
              </span>
              Services
            </Link>
            <Link to="/admin/users" className="premium-nav-link">
              <span className="premium-nav-icon">
                <PictureIcon name="user" size={20} />
              </span>
              Customers
            </Link>
            <Link to="/admin/reports" className="premium-nav-link">
              <span className="premium-nav-icon">
                <PictureIcon name="trending-up" size={20} />
              </span>
              Reports
            </Link>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="premium-main">
        {/* Top Bar */}
        <header className="premium-topbar">
          <div className="premium-search">
            <PictureIcon name="search" size={18} className="premium-search-icon" />
            <input 
              type="text" 
              placeholder="Search orders, customers..." 
              className="premium-search-input"
            />
          </div>

          <div className="premium-topbar-actions">
            <div className="premium-status-pill">
              <span className="premium-status-dot"></span>
              {readyCount} ready for pickup
            </div>

            <button className="premium-icon-btn">
              <PictureIcon name="bell" size={18} />
              {unreadNotifs > 0 && (
                <span className="premium-icon-btn-badge">{unreadNotifs}</span>
              )}
            </button>

            <button className="premium-btn-primary">
              <PictureIcon name="plus" size={18} />
              New order
            </button>

            <div className="premium-user-avatar">LG</div>
          </div>
        </header>

        {/* Content */}
        <div className="premium-content">
          <div className="premium-page-header">
            <h1 className="premium-page-title">Dashboard</h1>
            <p className="premium-page-subtitle">Overview of your laundry shop today.</p>
          </div>

          {/* Metrics Grid */}
          <div className="premium-metrics-grid">
            {METRICS.map((metric, idx) => {
              const IconComponent = metric.icon;
              return (
                <div key={idx} className="premium-metric-card">
                  <div className="premium-metric-header">
                    <div className={`premium-metric-icon ${metric.tone}`}>
                      <IconComponent size={24} />
                    </div>
                  </div>
                  <div className="premium-metric-value">{metric.value}</div>
                  <div className="premium-metric-label">{metric.label}</div>
                  <div className={`premium-metric-note ${metric.noteColor}`}>
                    {metric.note}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sales Overview */}
          <div className="premium-card">
            <div className="premium-card-header">
              <div>
                <h2 className="premium-card-title">Sales overview</h2>
                <p className="premium-card-subtitle">Paid orders only</p>
              </div>
              <div className="premium-chart-controls">
                {Object.keys(CHARTS).map((p) => (
                  <button
                    key={p}
                    className={`premium-chart-btn ${period === p ? 'active' : ''}`}
                    onClick={() => setPeriod(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="premium-sales-totals">
              {SALES_TOTALS.map((item, idx) => (
                <div key={idx} className="premium-sales-item">
                  <div className="premium-sales-value">{item.value}</div>
                  <div className="premium-sales-label">{item.label}</div>
                </div>
              ))}
            </div>

            <div className="premium-chart">
              {chart.values.map((value, idx) => (
                <div key={idx} className="premium-chart-bar">
                  <div 
                    className={`premium-chart-bar-fill ${idx === peak ? 'peak' : ''}`}
                    style={{ height: `${(value / max) * 100}%` }}
                  />
                  <div className="premium-chart-label">{chart.labels[idx]}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Status */}
          <div className="premium-card">
            <div className="premium-card-header">
              <div>
                <h2 className="premium-card-title">Order status</h2>
                <p className="premium-card-subtitle">{activeOrders} active orders</p>
              </div>
              <Link to="/admin/orders" className="premium-card-action">
                View all →
              </Link>
            </div>

            <div className="premium-status-grid">
              {STATUS_ROWS.map((row, idx) => (
                <div 
                  key={idx} 
                  className={`premium-status-row ${row.highlight ? 'highlight' : ''}`}
                >
                  <div className="premium-status-count">{row.value}</div>
                  <div className="premium-status-label">{row.label}</div>
                  <div className="premium-status-bar">
                    <div 
                      className="premium-status-bar-fill"
                      style={{ width: `${row.max > 0 ? (row.value / row.max) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
