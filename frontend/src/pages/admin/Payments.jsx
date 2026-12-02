import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AnimatedIcon from "../../components/AnimatedIcon";
import { AdminPage, PaymentModal, useStore, useToastState } from "./AdminUI";
import {
  PAYMENT_METHODS, PENDING, REJECTED, currentAccount,
  getOrders, peso,
} from "../../services/adminService";
import { getStaffOrders, updateStaffOrder } from "../../services/staffOrderService.js";
import "../../styles/payments.css";

/* ═══════════════════════════════════════════════════════
   SAMPLE DATA STRUCTURE
   ═══════════════════════════════════════════════════════ */

/*
Payment object structure:
{
  id: "pay-001",
  orderId: "LG-2017",
  customer: "Pedro Santos",
  method: "GCash" | "Cash",
  reference: "GC123757", // For digital payments
  amount: 135,
  isEstimate: false, // true if not weighed yet
  paymentStatus: "paid" | "unpaid" | "pending" | "refunded",
  weighStatus: "weighed" | "not_weighed",
  createdAt: "2024-11-28T15:54:00Z",
  paidAt: "2024-11-28T16:20:00Z" // null if not paid
}
*/

/* ═══════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════ */

const TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Needs confirmation" },
  { key: "unpaid", label: "Unpaid" },
  { key: "paid", label: "Paid" },
];

function avatarColor(name) {
  const colors = [
    { bg: "#CFF0F7", fg: "#0E4F6B" },
    { bg: "#E2E8F0", fg: "#334155" },
    { bg: "#D1FAE5", fg: "#065F46" },
    { bg: "#FEF0D0", fg: "#92400E" },
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return colors[hash % colors.length];
}

function initialsOf(name = "") {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function fmtCompactDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const month = d.toLocaleDateString("en-US", { month: "short" });
  const day = d.getDate();
  const time = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${month} ${day}, ${time}`;
}

function getPaymentIcon(method) {
  if (method === "Cash") return "cash";
  if (method === "GCash") return "gcash";
  return "cash";
}

function getPaymentStatusConfig(status) {
  const configs = {
    paid: { label: "Paid", bg: "#D1FAE5", color: "#065F46" },
    unpaid: { label: "Unpaid", bg: "#FED7AA", color: "#EA580C" },
    pending: { label: "Pending Verification", bg: "#FEF0D0", color: "#92400E" },
    refunded: { label: "Refunded", bg: "#F3F4F6", color: "#6B7280" },
  };
  return configs[status] || configs.unpaid;
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════ */

export default function Payments() {
  const localOrders = useStore(getOrders);
  const isServerOwner = currentAccount()?.role === "owner" && currentAccount()?.serverAuth;
  const [serverOrders, setServerOrders] = useState([]);
  const [serverError, setServerError] = useState("");
  const [ordersLoading, setOrdersLoading] = useState(Boolean(isServerOwner));
  const orders = isServerOwner ? serverOrders : localOrders;
  const [toastEl, toast] = useToastState();

  const [tab, setTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");
  const [modal, setModal] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    if (!isServerOwner) return undefined;
    let active = true;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const nextOrders = await getStaffOrders();
        if (active) {
          setServerOrders(nextOrders);
          setServerError("");
        }
      } catch (error) {
        if (active) setServerError(error.message || "Payments could not be loaded.");
      } finally {
        inFlight = false;
        if (active) setOrdersLoading(false);
      }
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    void refresh();
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("lg-order-updated", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("lg-order-updated", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [isServerOwner]);

  async function confirmServerPayment(order, form) {
    try {
      await updateStaffOrder(order.id, {
        confirmPayIt: true,
        paymentMethod: form.method,
        paymentRef: form.reference.trim(),
      });
      try {
        setServerOrders(await getStaffOrders());
        setServerError("");
      } catch (refreshError) {
        setServerError(refreshError.message || "Payment was confirmed, but the list could not be refreshed.");
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || "Payment could not be confirmed." };
    }
  }

  // Extract payment rows from orders
  const rows = useMemo(
    () =>
      orders
        .filter((o) => o.status !== PENDING && o.status !== REJECTED)
        .map((o) => ({
          ...o,
          amount: o.payment.state === "paid" ? o.payment.amount : o.total,
          isEstimate: o.payment.state !== "paid" && (!o.weight || o.weight === 0),
        })),
    [orders]
  );

  // Calculate stats
  const stats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const paid = rows.filter((o) => o.payment.state === "paid");
    const pending = rows.filter((o) => o.payment.state === "pending");
    const unpaid = rows.filter((o) => o.payment.state === "unpaid");

    const paidToday = paid.filter(
      (o) => o.payment.paidAt && new Date(o.payment.paidAt) >= startOfToday
    );

    return {
      needsConfirmation: {
        count: pending.length,
        amount: pending.reduce((sum, o) => sum + o.total, 0),
      },
      unpaid: {
        count: unpaid.length,
        amount: unpaid.reduce((sum, o) => sum + o.total, 0),
      },
      collectedToday: {
        count: paidToday.length,
        amount: paidToday.reduce((sum, o) => sum + o.payment.amount, 0),
      },
      totalCollected: {
        count: paid.length,
        amount: paid.reduce((sum, o) => sum + o.payment.amount, 0),
      },
    };
  }, [rows]);

  // Tab counts
  const counts = useMemo(() => {
    const c = { all: rows.length, pending: 0, unpaid: 0, paid: 0 };
    rows.forEach((o) => {
      const state = o.payment.state;
      if (c[state] !== undefined) c[state]++;
    });
    return c;
  }, [rows]);

  // Filtered list
  const filtered = useMemo(() => {
    let result = rows;

    // Filter by tab
    if (tab !== "all") {
      result = result.filter((o) => o.payment.state === tab);
    }

    // Filter by method
    if (methodFilter !== "All") {
      result = result.filter((o) => o.payment.method === methodFilter);
    }

    // Filter by search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          (o.payment.reference || "").toLowerCase().includes(q)
      );
    }

    // Sort: needs action first, then by date
    return result.sort((a, b) => {
      if (a.payment.state === "pending" && b.payment.state !== "pending")
        return -1;
      if (b.payment.state === "pending" && a.payment.state !== "pending")
        return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [rows, tab, searchQuery, methodFilter]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedList = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const startIndex = filtered.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endIndex = Math.min(currentPage * itemsPerPage, filtered.length);

  function handleCardClick(filterTab) {
    setTab(filterTab);
    setSearchQuery("");
    setMethodFilter("All");
    setCurrentPage(1);
  }

  function handleTabChange(newTab) {
    setTab(newTab);
    setCurrentPage(1);
  }

  function handleSearch(e) {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }

  function handleMethodChange(e) {
    setMethodFilter(e.target.value);
    setCurrentPage(1);
  }

  function clearFilters() {
    setTab("all");
    setSearchQuery("");
    setMethodFilter("All");
    setCurrentPage(1);
  }

  const hasActiveFilters =
    tab !== "all" || searchQuery.trim() !== "" || methodFilter !== "All";

  return (
    <AdminPage
      title="Payments"
      subtitle="Review payments, confirm paid orders, and fix mistakes"
      showNotifications={false}
      actions={
        <div className="pay-header-actions">
          <button type="button" className="pay-date-btn">
            Nov 1 – Nov 28, 2026
          </button>
          <button type="button" className="ad-btn ghost">
            Export CSV
          </button>
        </div>
      }
    >
      {isServerOwner && serverError && <p className="ad-notice error" role="alert">{serverError}</p>}
      {/* Summary cards */}
      <div className="pay-summary-grid">
        <button
          type="button"
          className="pay-summary-card"
          onClick={() => handleCardClick("pending")}
        >
          <div
            className="pay-summary-icon"
            style={{ background: "#FED7AA", color: "#EA580C" }}
          >
            <AnimatedIcon name="clock" size={20} />
          </div>
          <div className="pay-summary-content">
            <div className="pay-summary-label">Needs confirmation</div>
            <div className="pay-summary-value">
              {stats.needsConfirmation.count}
            </div>
            <div className="pay-summary-detail">
              {peso(stats.needsConfirmation.amount)} waiting
            </div>
          </div>
        </button>

        <button
          type="button"
          className="pay-summary-card"
          onClick={() => handleCardClick("unpaid")}
        >
          <div
            className="pay-summary-icon"
            style={{ background: "#FEE2E2", color: "#DC2626" }}
          >
            <AnimatedIcon name="alert-circle" size={20} />
          </div>
          <div className="pay-summary-content">
            <div className="pay-summary-label">Unpaid</div>
            <div className="pay-summary-value">{stats.unpaid.count}</div>
            <div className="pay-summary-detail">
              {peso(stats.unpaid.amount)} outstanding
            </div>
          </div>
        </button>

        <button
          type="button"
          className="pay-summary-card"
          onClick={() => handleCardClick("paid")}
        >
          <div
            className="pay-summary-icon"
            style={{ background: "#CFF0F7", color: "#0E7490" }}
          >
            <AnimatedIcon name="trending-up" size={20} />
          </div>
          <div className="pay-summary-content">
            <div className="pay-summary-label">Collected today</div>
            <div className="pay-summary-value">
              {peso(stats.collectedToday.amount)}
            </div>
            <div className="pay-summary-detail">
              {stats.collectedToday.count} payment
              {stats.collectedToday.count !== 1 ? "s" : ""}
            </div>
          </div>
        </button>

        <div className="pay-summary-card">
          <div
            className="pay-summary-icon"
            style={{ background: "#CFF0F7", color: "#0E7490" }}
          >
            <AnimatedIcon name="wallet" size={20} />
          </div>
          <div className="pay-summary-content">
            <div className="pay-summary-label">Total collected</div>
            <div className="pay-summary-value">
              {peso(stats.totalCollected.amount)}
            </div>
            <div className="pay-summary-detail">
              {stats.totalCollected.count} paid order
              {stats.totalCollected.count !== 1 ? "s" : ""}
            </div>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="pay-filter-bar">
        <div className="pay-tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`pay-tab ${tab === t.key ? "active" : ""}`}
              onClick={() => handleTabChange(t.key)}
            >
              {t.label}
              <span className="pay-tab-badge">{counts[t.key]}</span>
            </button>
          ))}
        </div>

        <div className="pay-search-wrap">
          <input
            type="search"
            placeholder="Search order, customer or reference"
            value={searchQuery}
            onChange={handleSearch}
            className="pay-search-input"
          />
          <AnimatedIcon name="search" size={18} className="pay-search-icon" />
        </div>

        <select
          value={methodFilter}
          onChange={handleMethodChange}
          className="pay-method-select"
        >
          <option value="All">All methods</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Table or empty state */}
      {ordersLoading ? (
        <div className="pay-empty-state" role="status">Loading payments…</div>
      ) : filtered.length === 0 ? (
        <div className="pay-empty-state">
          <AnimatedIcon name="wallet" size={48} className="pay-empty-icon" />
          <div className="pay-empty-title">No payments found</div>
          <div className="pay-empty-subtitle">
            {hasActiveFilters
              ? "Try a different search or filter"
              : "Payments will appear after bookings are accepted"}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              className="ad-btn ghost small"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="pay-table-card">
            <div className="pay-table-scroll">
              <table className="pay-table ptbl-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Method</th>
                    <th style={{ textAlign: "right" }}>
                      Amount
                    </th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedList.map((order) => {
                    const { bg, fg } = avatarColor(order.customer);
                    const paymentIconName = getPaymentIcon(order.payment.method);
                    const statusConfig = getPaymentStatusConfig(
                      order.payment.state
                    );
                    const needsAction = order.payment.state === "pending";

                    return (
                      <tr key={order.id} className="pay-table-row">
                        {/* Order */}
                        <td>
                          <div className="pay-order-cell">
                            <Link
                              to={`/admin/orders/${order.id}`}
                              className="pay-order-link"
                            >
                              #{order.id}
                            </Link>
                            <div className="pay-order-date">
                              {fmtCompactDateTime(
                                order.payment.paidAt || order.createdAt
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Customer */}
                        <td>
                          <div className="pay-customer-cell">
                            <div
                              className="pay-avatar"
                              style={{ background: bg, color: fg }}
                            >
                              {initialsOf(order.customer)}
                            </div>
                            <span className="pay-customer-name">
                              {order.customer}
                            </span>
                          </div>
                        </td>

                        {/* Method */}
                        <td>
                          <div className="pay-method-cell">
                            <span className="pay-method-chip">
                              <AnimatedIcon name={paymentIconName} size={14} />
                              {order.payment.method}
                            </span>
                            {order.payment.reference && (
                              <span className="pay-reference">
                                {order.payment.reference}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Amount */}
                        <td style={{ textAlign: "right" }}>
                          <div className="pay-amount-cell">
                            <span
                              className={`pay-amount ${
                                order.isEstimate ? "estimate" : ""
                              }`}
                            >
                              {order.isEstimate ? "~" : ""}
                              {peso(order.amount)}
                            </span>
                            {order.isEstimate && (
                              <span className="pay-estimate-note">
                                Estimate, awaiting weighing
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Status */}
                        <td>
                          <span
                            className="pay-status-chip"
                            style={{
                              background: statusConfig.bg,
                              color: statusConfig.color,
                            }}
                          >
                            {statusConfig.label}
                          </span>
                        </td>

                        {/* Action */}
                        <td style={{ textAlign: "right" }}>
                          <div className="pay-action-cell">
                            {order.payment.state === "paid" ? (
                              <>
                                <button
                                  type="button"
                                  className="pay-action-btn ghost"
                                  onClick={() =>
                                    (window.location.href = `/admin/orders/${order.id}`)
                                  }
                                >
                                  <AnimatedIcon name="eye" size={14} />
                                  View
                                </button>
                                <button
                                  type="button"
                                  className="pay-action-more"
                                  aria-label="More actions"
                                >
                                  <AnimatedIcon name="more-horizontal" size={16} />
                                </button>
                              </>
                            ) : order.isEstimate ? (
                              <Link
                                to={`/admin/orders/${order.id}`}
                                className="pay-action-btn outline"
                              >
                                Weigh order
                              </Link>
                            ) : (
                              <button
                                type="button"
                                className="pay-action-btn primary"
                                onClick={() =>
                                  setModal({ order, mode: "confirm" })
                                }
                              >
                                Confirm
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer */}
          <div className="pay-table-footer">
            <div className="pay-footer-info">
              Showing {startIndex} to {endIndex} of {filtered.length}
            </div>
            <div className="pay-pagination">
              <button
                type="button"
                className="pay-page-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                aria-label="Previous page"
              >
                <AnimatedIcon name="back" size={16} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    className={`pay-page-num ${
                      currentPage === page ? "active" : ""
                    }`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                )
              )}
              <button
                type="button"
                className="pay-page-btn"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                aria-label="Next page"
              >
                <AnimatedIcon name="chevron-right" size={16} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Modal */}
      {modal && (
        <PaymentModal
          order={orders.find((o) => o.id === modal.order.id) || modal.order}
          mode={modal.mode}
          onConfirm={isServerOwner ? (form) => confirmServerPayment(modal.order, form) : undefined}
          onClose={() => setModal(null)}
          onDone={(message) => {
            setModal(null);
            toast(message);
          }}
        />
      )}

      {toastEl}
    </AdminPage>
  );
}
