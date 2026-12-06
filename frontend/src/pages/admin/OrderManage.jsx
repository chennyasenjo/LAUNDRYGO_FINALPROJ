import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PaymentReferenceCallout from "../../components/shared/PaymentReferenceCallout.jsx";
import OrderPickupBreakdown from "../../components/shared/OrderPickupBreakdown.jsx";
import {
  AdminPage,
  EmptyState,
  Field,
  Icon,
  Modal,
  PaymentModal,
  Pill,
  paymentLabel,
  paymentTone,
  statusTone,
  useStore,
  useToastState,
} from "./AdminUI";
import {
  FLOW,
  PENDING,
  REJECTED,
  REJECT_REASONS,
  acceptOrder,
  advanceOrder,
  blockReason,
  currentAccount,
  fmtDateTime,
  getOrder,
  nextStatus,
  peso,
  recordWeight,
  rejectOrder,
  returnForCorrection,
  validateReject,
  validateReturn,
  validateWeight,
} from "../../services/adminService";
import { getStaffOrder, updateStaffOrder } from "../../services/staffOrderService.js";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX  (what you see on the screen)       ║
   ║  Order Manage: change status, return for          ║
   ║  correction, weigh, reject and confirm payment    ║
   ╚═══════════════════════════════════════════════════╝ */

export default function OrderManage({ orderId: providedOrderId, isModal = false, onClose }) {
  const { id: routeOrderId } = useParams();
  const id = providedOrderId || routeOrderId;
  const localOrder = useStore(() => getOrder(id), [id]);
  const isServerOwner = currentAccount()?.role === "owner" && currentAccount()?.serverAuth;
  const [serverResult, setServerResult] = useState({ id: null, order: null, error: "" });
  const serverLoading = Boolean(isServerOwner && serverResult.id !== id);
  const serverOrder = serverResult.id === id ? serverResult.order : null;
  const serverError = serverResult.id === id ? serverResult.error : "";
  const [accepting, setAccepting] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [toastEl, toast] = useToastState();
  const [modal, setModal] = useState(null); // "reject" | "pay" | "editPay"
  const order = isServerOwner ? serverOrder : localOrder;

  useEffect(() => {
    if (!isServerOwner) return undefined;
    let active = true;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const result = await getStaffOrder(id);
        if (active) setServerResult({ id, order: result, error: "" });
      } catch (error) {
        if (active) setServerResult(current => current.id === id
          ? { ...current, error: error.message || "Order details could not be refreshed." }
          : { id, order: null, error: error.message || "Order details could not be loaded from the database." });
      } finally {
        inFlight = false;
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
  }, [id, isServerOwner]);

  async function acceptBooking() {
    if (accepting) return;
    if (!isServerOwner) {
      run(acceptOrder(order.id), "Booking accepted.");
      return;
    }
    setAccepting(true);
    try {
      const result = await updateStaffOrder(id, { acceptIt: true });
      const updated = await getStaffOrder(id);
      setServerResult({ id, order: updated, error: "" });
      toast(result.message || "Booking accepted.");
    } catch (error) {
      toast(error.message || "Booking could not be accepted.", "error");
    } finally {
      setAccepting(false);
    }
  }

  async function rejectBooking(form) {
    if (!isServerOwner) return rejectOrder(order.id, form);
    try {
      await updateStaffOrder(id, {
        rejectIt: true,
        rejectReason: form.reason,
        rejectNote: form.note,
      });
      const updated = await getStaffOrder(id);
      setServerResult({ id, order: updated, error: "" });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || "Booking could not be rejected." };
    }
  }

  if (isServerOwner && serverLoading) {
    return isModal
      ? <AdminOrderDialog title={`Loading order #${id}`} onClose={onClose}>Loading order details…</AdminOrderDialog>
      : <AdminPage title="Loading order" subtitle={`Loading order #${id} from the database…`} />;
  }

  if (!order) {
    const emptyState = (
      <EmptyState
        title={"We could not find order #" + id}
        text={serverError || "It may have been removed, or the link is wrong."}
        action={
          <Link to="/admin/orders" className="ad-btn primary small">
            Back to Order Queue
          </Link>
        }
      />
    );
    if (isModal) return <AdminOrderDialog title="Order not found" onClose={onClose}>{emptyState}</AdminOrderDialog>;
    return (
      <AdminPage title="Order not found">{emptyState}</AdminPage>
    );
  }

  const next = nextStatus(order);
  const blocked = next ? blockReason(order, next) : "";
  const isPending = order.status === PENDING;
  const isRejected = order.status === REJECTED;
  const isReleased = order.status === "Released";
  const inFlow = FLOW.includes(order.status);
  const canReturn = !isServerOwner && inFlow && !isReleased && order.status !== "Received";

  function run(result, message) {
    if (result.ok) toast(message);
    else toast(result.error || "Please check the form.", "error");
    return result;
  }

  async function saveWeight(orderId, weightKg) {
    if (!isServerOwner) return recordWeight(orderId, weightKg);
    try {
      await updateStaffOrder(orderId, { weightKg: Number(weightKg) });
      const updated = await getStaffOrder(orderId);
      setServerResult({ id: orderId, order: updated, error: "" });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || "Weight could not be saved." };
    }
  }

  async function advanceCurrentOrder() {
    if (advancing) return;
    setAdvancing(true);
    try {
      if (!isServerOwner) {
        run(advanceOrder(order.id), "Moved to " + next + ".");
        return;
      }
      const result = await updateStaffOrder(id, { advanceIt: true });
      const updated = await getStaffOrder(id);
      setServerResult({ id, order: updated, error: "" });
      toast(result.message || "Order stage advanced.");
    } catch (error) {
      toast(error.message || "Order stage could not be advanced.", "error");
    } finally {
      setAdvancing(false);
    }
  }

  async function confirmServerPayment(form) {
    try {
      await updateStaffOrder(id, {
        confirmPayIt: true,
        paymentMethod: form.method,
        paymentAmount: Number(form.amount),
        paymentRef: form.reference.trim(),
      });
      try {
        const updated = await getStaffOrder(id);
        setServerResult({ id, order: updated, error: "" });
      } catch (refreshError) {
        setServerResult(current => ({ ...current, error: refreshError.message || "Payment was confirmed, but the order could not be refreshed." }));
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message || "Payment could not be confirmed." };
    }
  }

  const orderContent = (
    <>
      {isServerOwner && serverError && <p className="ad-notice warn" role="alert">{serverError}</p>}
      <section className="ad-card ad-order-progress">
        {!isModal && (
          <div className="ad-status-row">
            <Pill tone={statusTone(order.status)}>{order.status}</Pill>
            <Pill tone={paymentTone(order.payment.state)}>{paymentLabel(order)}</Pill>
            <strong className="ad-status-total">{(order.weight ? "" : "~") + peso(order.total)}</strong>
          </div>
        )}
        <Steps status={order.status} showInactiveFlow={isModal} />
      </section>

      <div className={`ad-manage ${isModal ? "ad-order-layout" : "ad-order-page-layout"}`}>
        <div className="ad-stack ad-order-actions">
          {/* Change status */}
          <section className="ad-card">
            <h2>Change status</h2>

            {isPending && (
              <>
                <p className="ad-text">This booking is waiting for your approval.</p>
                <div className="ad-btn-row">
                  <button type="button" className="ad-btn primary" disabled={accepting} onClick={acceptBooking}>
                    {accepting ? "Accepting…" : "Accept booking"}
                  </button>
                  <button type="button" className="ad-btn danger" onClick={() => setModal("reject")}>
                    Reject
                  </button>
                </div>
              </>
            )}

            {isRejected && <p className="ad-text">This booking was rejected. No more changes can be made.</p>}
            {isReleased && <p className="ad-text">This order is complete. The laundry was released to the customer.</p>}

            {inFlow && !isReleased && (
              <>
                <p className="ad-text">
                  Current step: <strong>{order.status}</strong>. Next step: <strong>{next}</strong>.
                </p>
                {blocked && (
                  <div className="ad-notice warn" role="alert">
                    {blocked}
                  </div>
                )}
                <div className="ad-btn-row">
                  {next === "Released" ? (
                    <Link to="/admin/pickup" className="ad-btn primary">
                      Verify pickup QR
                    </Link>
                  ) : (
                    <button type="button" className="ad-btn primary" disabled={!!blocked || advancing} onClick={advanceCurrentOrder}>
                      {advancing ? "Advancing…" : isServerOwner ? "Advance to Next Stage" : `Move to ${next}`}
                    </button>
                  )}
                </div>
              </>
            )}
          </section>

          {/* Weight */}
          {inFlow && !isReleased && (
            <section className="ad-card">
              <h2>Final weight</h2>
              <WeightForm key={order.id + ":" + order.weight} order={order} onSave={saveWeight} onResult={run} isModal={isModal} />
            </section>
          )}

          {/* Payment */}
          {(inFlow || isPending) && (
            <section className="ad-card">
              <h2>Payment</h2>
              {isModal && <p className="ad-section-hint">Review the submitted payment or confirm cash/GCash once the final weight is recorded.</p>}
              {isModal && (
                <div className="ad-order-payment-overview">
                  <div>
                    <span>Method</span>
                    <strong>{order.payment.method || "Not recorded"}</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <Pill tone={paymentTone(order.payment.state)}>{paymentLabel(order)}</Pill>
                  </div>
                  <div>
                    <span>{order.payment.state === "paid" ? "Paid amount" : "Amount due"}</span>
                    <strong>{order.payment.state === "paid" ? peso(order.payment.amount) : peso(order.total)}</strong>
                  </div>
                </div>
              )}
              {isModal && order.payment.method === "GCash" && order.payment.reference && (
                <PaymentReferenceCallout
                  reference={order.payment.reference}
                  senderPhone={order.payment.senderPhone}
                  note={order.payment.note}
                />
              )}
              <dl className="ad-kv">
                {!isModal && <Row label="Method" value={order.payment.method} />}
                {!isModal && <Row label="Status" value={<Pill tone={paymentTone(order.payment.state)}>{paymentLabel(order)}</Pill>} />}
                {!isModal && <Row label="Amount" value={order.payment.state === "paid" ? peso(order.payment.amount) : peso(order.total)} />}
                {order.payment.reference && !(isModal && order.payment.method === "GCash") && <Row label="Reference" value={order.payment.reference} />}
                {order.payment.senderPhone && !(isModal && order.payment.method === "GCash" && order.payment.reference) && <Row label="Sender mobile" value={order.payment.senderPhone} />}
                {order.payment.note && !(isModal && order.payment.method === "GCash" && order.payment.reference) && <Row label="Payment note" value={order.payment.note} />}
                {order.payment.submittedAt && order.payment.state === "pending" && <Row label="Submitted on" value={fmtDateTime(order.payment.submittedAt)} />}
                {order.payment.paidAt && <Row label="Paid on" value={fmtDateTime(order.payment.paidAt)} />}
              </dl>

              {order.payment.state === "paid" ? (
                !isServerOwner && (
                <div className="ad-btn-row">
                  <button type="button" className="ad-btn ghost" onClick={() => setModal("editPay")}>
                    Edit payment
                  </button>
                </div>
                )
              ) : order.weight > 0 ? (
                <div className="ad-btn-row">
                  <button type="button" className="ad-btn primary" onClick={() => setModal("pay")}>
                    {isModal && order.payment.state === "pending" && order.payment.method === "GCash" ? "Confirm GCash Payment" : "Confirm payment"}
                  </button>
                </div>
              ) : (
                <p className="ad-hint">Record the final weight first. Then you can confirm the payment.</p>
              )}
            </section>
          )}

          {isModal && <OrderPickupBreakdown order={order} />}

          {/* Return for correction */}
          {canReturn && (
            <section className="ad-card">
              <h2>Return for correction</h2>
              <p className="ad-text">Found a mistake? Send the order back to an earlier step. The reason is saved in the history.</p>
              <ReturnForm key={order.status} order={order} onResult={run} />
            </section>
          )}
        </div>

        <div className="ad-stack ad-order-summary">
          {isModal ? (
            <>
              <section className="ad-card ad-order-summary-card">
                <h2>Order &amp; Pricing Summary</h2>
                <dl className="ad-kv">
                  <Row label="Service" value={order.service} />
                  <Row label="Order type" value={order.source === "walk_in" ? "Walk-in" : "Booking"} />
                  <Row label="Rate" value={peso(order.pricePerKg) + "/kg"} />
                  <div className="ad-kv-row ad-order-addon-row">
                    <dt>Add-ons</dt>
                    <dd className="ad-order-addon-list">
                      {order.addOns?.length ? order.addOns.map((addOn, index) => (
                        <span className="ad-order-addon" key={`${addOn.name}-${index}`}>
                          {addOn.price == null ? addOn.name : `${addOn.name} (${peso(addOn.price)})`}
                        </span>
                      )) : <span className="ad-order-addon-empty">None</span>}
                    </dd>
                  </div>
                  <Row label="Estimated weight" value={order.estWeight + " kg"} />
                  <Row label="Final weight" value={order.weight ? order.weight + " kg" : "Not weighed yet"} />
                  <div className="ad-kv-row ad-order-total-row">
                    <dt>{order.weight ? "Final total" : "Estimated total"}</dt>
                    <dd>{peso(order.total)}</dd>
                  </div>
                </dl>
              </section>

              <section className="ad-card ad-order-summary-card">
                <h2>Customer &amp; Timeline Info</h2>
                <dl className="ad-kv">
                  <Row icon="user" label="Customer" value={order.customer} />
                  <Row icon="phone" label="Mobile number" value={order.phone} />
                  <Row icon="calendar" label="Booked on" value={fmtDateTime(order.createdAt)} />
                  <Row icon="clock" label="Received on" value={fmtDateTime(order.receivedAt)} />
                  <Row icon="clock" label="Released on" value={fmtDateTime(order.releasedAt)} />
                  <Row icon="file-search" label="Special instructions" value={order.notes} />
                  {isRejected && <Row icon="alert-circle" label="Reject reason" value={order.rejectReason} />}
                </dl>
              </section>

              <section className="ad-card ad-order-summary-card">
                <h2>Activity</h2>
                <ol className="ad-timeline ad-order-activity-list">
                  {[...order.history].reverse().map((h, i) => (
                    <li key={h.at + i}>
                      <span className="ad-dot" />
                      <div>
                        <p>{h.text}</p>
                        <small>{fmtDateTime(h.at)} · {h.by}</small>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          ) : (
            <>
              <section className="ad-card">
                <h2>Order details</h2>
                <dl className="ad-kv">
                  <Row label="Customer" value={order.customer} />
                  <Row label="Mobile number" value={order.phone} />
                  <Row label="Service" value={order.service} />
                  <Row label="Order type" value={order.source === "walk_in" ? "Walk-in" : "Booking"} />
                  <Row label="Rate" value={peso(order.pricePerKg) + "/kg"} />
                  <Row label="Add-ons" value={order.addOns?.length ? order.addOns.map(addOn => addOn.price == null ? addOn.name : `${addOn.name} (${peso(addOn.price)})`).join(", ") : "None"} />
                  <Row label="Estimated weight" value={order.estWeight + " kg"} />
                  <Row label="Final weight" value={order.weight ? order.weight + " kg" : "Not weighed yet"} />
                  <Row label={order.weight ? "Final total" : "Estimated total"} value={peso(order.total)} strong />
                  <Row label="Booked on" value={fmtDateTime(order.createdAt)} />
                  <Row label="Special instructions" value={order.notes} />
                  <Row label="Received on" value={fmtDateTime(order.receivedAt)} />
                  <Row label="Released on" value={fmtDateTime(order.releasedAt)} />
                  {isRejected && <Row label="Reject reason" value={order.rejectReason} />}
                </dl>
              </section>

              <section className="ad-card">
                <h2>History</h2>
                <ol className="ad-timeline">
                  {[...order.history].reverse().map((h, i) => (
                    <li key={h.at + i}>
                      <span className="ad-dot" />
                      <div>
                        <p>{h.text}</p>
                        <small>{fmtDateTime(h.at)} · {h.by}</small>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </div>
      </div>

      {/* Pop-ups */}
      {modal === "reject" && (
        <RejectModal
          order={order}
          onSubmit={rejectBooking}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            toast("Booking rejected.");
          }}
        />
      )}
      {(modal === "pay" || modal === "editPay") && (
        <PaymentModal
          order={order}
          mode={modal === "pay" ? "confirm" : "edit"}
          onConfirm={isServerOwner ? confirmServerPayment : undefined}
          onClose={() => setModal(null)}
          onDone={(message) => {
            setModal(null);
            toast(message);
          }}
        />
      )}

      {toastEl}
    </>
  );
  if (isModal && modal === "reject") {
    return (
      <RejectModal
        order={order}
        onSubmit={rejectBooking}
        onClose={() => setModal(null)}
        onDone={() => {
          setModal(null);
          toast("Booking rejected.");
        }}
      />
    );
  }
  if (isModal && (modal === "pay" || modal === "editPay")) {
    return (
      <PaymentModal
        order={order}
        mode={modal === "pay" ? "confirm" : "edit"}
        onConfirm={isServerOwner ? confirmServerPayment : undefined}
        onClose={() => setModal(null)}
        onDone={(message) => {
          setModal(null);
          toast(message);
        }}
      />
    );
  }
  if (isModal) {
    return (
      <AdminOrderDialog
        title={`Order #${order.id}`}
        subtitle={`${order.customer} · ${order.service}`}
        badges={
          <>
            <Pill tone={statusTone(order.status)}>{order.status}</Pill>
            <Pill tone={paymentTone(order.payment.state)}>{paymentLabel(order)}</Pill>
            <Pill tone="gray">{order.weight ? `${order.weight} kg final` : `~${order.estWeight} kg estimated`}</Pill>
          </>
        }
        total={(order.weight ? "" : "~") + "₱" + Number(order.total || 0).toFixed(2)}
        onClose={onClose}
        suspendEscape={Boolean(modal)}
      >
        {orderContent}
      </AdminOrderDialog>
    );
  }
  return (
    <AdminPage
      title={"Order #" + order.id}
      subtitle={order.customer + " · " + order.service}
      actions={
        <Link to="/admin/orders" className="ad-btn ghost">
          <Icon name="back" /> Order Queue
        </Link>
      }
    >
      {orderContent}
    </AdminPage>
  );
}

function AdminOrderDialog({ title, subtitle, badges, total, onClose, children, suspendEscape = false }) {
  useEffect(() => {
    if (suspendEscape) return undefined;
    const closeOnEscape = event => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose, suspendEscape]);

  return (
    <div className="ad-order-modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose?.()}>
      <section className="ad-order-modal" role="dialog" aria-modal="true" aria-labelledby="ad-order-modal-title">
        <header className="ad-order-modal-header">
          <div className="ad-order-modal-heading">
            <div className="ad-order-modal-copy">
              <span className="ad-order-modal-eyebrow">ORDER DETAILS</span>
              <h2 id="ad-order-modal-title">{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {badges && <div className="ad-order-modal-badges">{badges}</div>}
          </div>
          <div className="ad-order-modal-actions">
            {total && <strong className="ad-order-modal-total">{total}</strong>}
            <button type="button" className="ad-order-modal-close" onClick={onClose} aria-label="Close order details"><Icon name="x" size={18} /></button>
          </div>
        </header>
        <div className="ad-order-modal-content">{children}</div>
      </section>
    </div>
  );
}

/* ---------- Small JSX pieces ---------- */

function Row({ label, value, strong, icon }) {
  return (
    <div className="ad-kv-row">
      <dt>{icon && <Icon name={icon} size={14} scale={1} />}{label}</dt>
      <dd className={strong ? "strong" : undefined}>{value || "—"}</dd>
    </div>
  );
}

// The 8 steps of an order
function Steps({ status, showInactiveFlow = false }) {
  if (status === PENDING && !showInactiveFlow) return <p className="ad-hint">Waiting for approval. The steps start after you accept the booking.</p>;
  if (status === REJECTED && !showInactiveFlow) return <p className="ad-hint">This booking was rejected.</p>;

  const current = FLOW.indexOf(status);
  const inactive = status === PENDING || status === REJECTED;
  return (
    <>
      {status === PENDING && <p className="ad-hint">Waiting for approval. The steps start after you accept the booking.</p>}
      {status === REJECTED && <p className="ad-hint">This booking was rejected.</p>}
      <ol className="ad-steps">
        {FLOW.map((label, i) => {
          const state = inactive
            ? "todo"
            : i < current || status === "Released" ? "done" : i === current ? "current" : "todo";
          return (
            <li key={label} className={"ad-step " + state}>
              <span className="ad-step-dot">{state === "done" && <Icon name="check" size={12} />}</span>
              <span className="ad-step-label">{label}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/* ---------- Record the final weight ---------- */
function WeightForm({ order, onSave, onResult, isModal = false }) {
  const [value, setValue] = useState(order.weight ? String(order.weight) : "");
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const locked = order.payment.state === "paid";
  const error = (touched ? validateWeight(value) : "") || serverError;
  const preview = !validateWeight(value) ? Number(value) * order.pricePerKg : null;

  async function submit(e) {
    e.preventDefault();
    setTouched(true);
    setServerError("");
    if (saving || validateWeight(value)) return;
    setSaving(true);
    try {
      const result = await onSave(order.id, value);
      if (!result.ok) {
        setServerError(result.error || (result.errors && result.errors.weight) || "Could not save the weight.");
        return;
      }
      onResult(result, "Weight saved.");
    } catch (error) {
      setServerError(error.message || "Could not save the weight.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field
        id="weight"
        label="Weight (kg)"
        suffix={isModal ? "kg" : undefined}
        hint={preview !== null ? "Final total: " + peso(Math.round(preview * 100) / 100) : "Weigh the laundry and type the kg, for example 4.5"}
        error={error}
        inputMode="decimal"
        autoComplete="off"
        maxLength={6}
        disabled={locked}
        value={value}
        onChange={(e) => {
          setValue(e.target.value.replace(/[^\d.]/g, ""));
          setServerError("");
        }}
        onBlur={() => setTouched(true)}
      />
      {locked && <p className="ad-hint">The payment is already confirmed. To change the weight, undo the payment first.</p>}
      <div className="ad-btn-row">
        <button type="submit" className="ad-btn ghost" disabled={locked || saving}>
          {saving ? "Saving…" : "Save weight"}
        </button>
      </div>
    </form>
  );
}

/* ---------- Send the order back to an earlier step ---------- */
function ReturnForm({ order, onResult }) {
  const options = FLOW.slice(0, FLOW.indexOf(order.status));
  const [form, setForm] = useState({ toStatus: options[options.length - 1] || "", reason: "" });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const errors = validateReturn(form, order);
  const show = (f) => ((touched[f] || submitted) && errors[f]) || serverErrors[f];
  const set = (f) => (e) => {
    setForm((x) => ({ ...x, [f]: e.target.value }));
    setServerErrors({});
  };

  function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    const result = returnForCorrection(order.id, form);
    if (!result.ok) {
      setServerErrors(result.errors || {});
      onResult(result, "");
      return;
    }
    onResult(result, "Order returned to " + form.toStatus + ".");
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field id="return-to" as="select" label="Return to step" error={show("toStatus")} value={form.toStatus} onChange={set("toStatus")} onBlur={() => setTouched((t) => ({ ...t, toStatus: true }))}>
        {options.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </Field>
      <Field
        id="return-reason"
        as="textarea"
        rows={3}
        label="Reason"
        hint="At least 8 characters."
        error={show("reason")}
        maxLength={200}
        value={form.reason}
        onChange={set("reason")}
        onBlur={() => setTouched((t) => ({ ...t, reason: true }))}
      />
      <div className="ad-btn-row">
        <button type="submit" className="ad-btn danger">
          Return order
        </button>
      </div>
    </form>
  );
}

/* ---------- Reject a booking ---------- */
function RejectModal({ order, onClose, onDone, onSubmit }) {
  const [form, setForm] = useState({ reason: "", note: "" });
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const errors = validateReject(form);
  const set = (f) => (e) => {
    setForm((x) => ({ ...x, [f]: e.target.value }));
    setServerError("");
  };

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      const result = onSubmit ? await onSubmit(form) : rejectOrder(order.id, form);
      if (!result.ok) {
        setServerError(result.error || "Please check the form.");
        return;
      }
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Reject booking"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ad-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="reject-form" className="ad-btn danger solid" disabled={saving}>
            {saving ? "Rejecting…" : "Reject booking"}
          </button>
        </>
      }
    >
      <p className="ad-modal-lead">
        Order #{order.id} · {order.customer}
      </p>
      {serverError && (
        <div className="ad-notice error" role="alert">
          {serverError}
        </div>
      )}
      <form id="reject-form" onSubmit={submit} noValidate>
        <Field id="rj-reason" as="select" label="Reason" error={submitted ? errors.reason : ""} value={form.reason} onChange={set("reason")}>
          <option value="">Select a reason</option>
          {REJECT_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Field>
        <Field
          id="rj-note"
          as="textarea"
          rows={3}
          label={form.reason === "Other" ? "Explain" : "Note (optional)"}
          error={submitted ? errors.note : ""}
          maxLength={200}
          value={form.note}
          onChange={set("note")}
        />
      </form>
    </Modal>
  );
}
