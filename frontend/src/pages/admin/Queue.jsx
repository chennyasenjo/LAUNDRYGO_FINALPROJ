import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AdminPage, EmptyState, Icon, Pill, paymentLabel, paymentTone, statusTone, useStore } from "./AdminUI";
import { GROUPS, fmtDateTime, getOrders, groupOf, peso } from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX  (what you see on the screen)       ║
   ║  Order Queue: view all orders, search and filter  ║
   ╚═══════════════════════════════════════════════════╝ */

const PAGE_SIZE = 10;

export default function Queue() {
  const [params, setParams] = useSearchParams();
  const orders = useStore(getOrders);

  const group = GROUPS.includes(params.get("group")) ? params.get("group") : "All";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [payment, setPayment] = useState("all");
  const [limit, setLimit] = useState(PAGE_SIZE);

  // Number of orders in each group (shown on the chips)
  const counts = useMemo(() => {
    const c = { All: orders.length };
    orders.forEach((o) => {
      const g = groupOf(o.status);
      c[g] = (c[g] || 0) + 1;
    });
    return c;
  }, [orders]);

  const list = useMemo(() => filterOrders(orders, { group, query, payment, sort }), [orders, group, query, payment, sort]);
  const visible = list.slice(0, limit);
  const filtersOn = group !== "All" || query.trim() !== "" || payment !== "all";

  function chooseGroup(g) {
    setParams(g === "All" ? {} : { group: g });
    setLimit(PAGE_SIZE);
  }

  function clearFilters() {
    setParams({});
    setQuery("");
    setPayment("all");
    setSort("newest");
    setLimit(PAGE_SIZE);
  }

  // Only letters, numbers, spaces and # . ' - are allowed in the search box
  function onSearch(e) {
    setQuery(e.target.value.replace(/[^\p{L}\p{N}\s#.'-]/gu, "").slice(0, 50));
    setLimit(PAGE_SIZE);
  }

  return (
    <AdminPage title="Order Queue" subtitle={orders.length + " orders in total. Tap an order to manage it."}>
      {/* Filter chips */}
      <div className="ad-chips" role="tablist" aria-label="Order groups">
        {GROUPS.map((g) => (
          <button key={g} type="button" role="tab" aria-selected={group === g} className={"ad-chip" + (group === g ? " on" : "")} onClick={() => chooseGroup(g)}>
            {g} <em>{counts[g] || 0}</em>
          </button>
        ))}
      </div>

      {/* Search and filters */}
      <div className="ad-bar">
        <label className="ad-search">
          <Icon name="search" />
          <input type="search" placeholder="Search order ID, customer or phone" aria-label="Search orders" value={query} onChange={onSearch} maxLength={50} autoComplete="off" />
        </label>

        <select aria-label="Payment filter" value={payment} onChange={(e) => setPayment(e.target.value)}>
          <option value="all">All payments</option>
          <option value="unpaid">Unpaid</option>
          <option value="pending">Awaiting confirmation</option>
          <option value="paid">Paid</option>
        </select>

        <select aria-label="Sort orders" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="total">Highest total</option>
          <option value="name">Customer A–Z</option>
        </select>
      </div>

      {/* Results */}
      {visible.length === 0 ? (
        <EmptyState
          title="No orders found"
          text={filtersOn ? "Try a different search or filter." : "New bookings will show here."}
          action={
            filtersOn && (
              <button type="button" className="ad-btn ghost small" onClick={clearFilters}>
                Clear filters
              </button>
            )
          }
        />
      ) : (
        <>
          <p className="ad-count" aria-live="polite">
            Showing {visible.length} of {list.length} {list.length === 1 ? "order" : "orders"}
          </p>

          <div className="ad-orders">
            {visible.map((o) => (
              <Link key={o.id} to={"/admin/orders/" + o.id} className="ad-order">
                <div className="ad-order-main">
                  <div className="ad-order-top">
                    <strong>#{o.id}</strong>
                    <Pill tone={statusTone(o.status)}>{o.status}</Pill>
                  </div>
                  <p className="ad-order-name">
                    {o.customer} <span>· {o.phone}</span>
                  </p>
                  <p className="ad-muted">
                    {o.service} · {o.weight ? o.weight + " kg" : "~" + o.estWeight + " kg (estimate)"}
                  </p>
                </div>
                <div className="ad-order-side">
                  <strong>{(o.weight ? "" : "~") + peso(o.total)}</strong>
                  <Pill tone={paymentTone(o.payment.state)}>{paymentLabel(o)}</Pill>
                  <span className="ad-muted">{fmtDateTime(o.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>

          {list.length > visible.length && (
            <div className="ad-more">
              <button type="button" className="ad-btn ghost" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
                Show more
              </button>
            </div>
          )}
        </>
      )}
    </AdminPage>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

function filterOrders(orders, { group, query, payment, sort }) {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  const digits = q.replace(/\D/g, "");

  const found = orders.filter((o) => {
    if (group !== "All" && groupOf(o.status) !== group) return false;
    if (payment !== "all" && o.payment.state !== payment) return false;
    if (!q) return true;
    return (
      o.id.toLowerCase().includes(q) ||
      o.customer.toLowerCase().includes(q) ||
      (digits.length >= 3 && o.phone.includes(digits))
    );
  });

  const sorters = {
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    oldest: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    total: (a, b) => b.total - a.total,
    name: (a, b) => a.customer.localeCompare(b.customer),
  };
  return [...found].sort(sorters[sort] || sorters.newest);
}
