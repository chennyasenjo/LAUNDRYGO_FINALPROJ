import { useState } from "react";
import { ServiceThumb } from "./PortalIcon.jsx";
import { peso } from "../../services/adminService.js";

export default function OrderPickupBreakdown({ order }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const pickupCode = `#${order.id}`;
  const finalWeight = Number(order.weight);
  const estimatedWeight = Number(order.estWeight);
  const hasFinalWeight = finalWeight > 0;
  const weightValue = hasFinalWeight ? finalWeight : estimatedWeight;
  const weightText = hasFinalWeight
    ? `${order.weight} kg final`
    : estimatedWeight > 0 ? `~${order.estWeight} kg estimated` : "Not recorded";
  const rate = Number(order.pricePerKg);
  const serviceSubtotal = weightValue > 0 && rate > 0
    ? `${weightValue} kg × ${peso(rate)}/kg = ${peso(Math.round(weightValue * rate * 100) / 100)}`
    : "Not recorded";

  async function copyPickupCode() {
    setCopied(false);
    setCopyError("");
    if (!navigator.clipboard?.writeText) {
      setCopyError("Clipboard access is unavailable. Please copy the code manually.");
      return;
    }

    try {
      await navigator.clipboard.writeText(pickupCode);
      setCopied(true);
    } catch {
      setCopyError("Could not copy the code. Please copy it manually.");
    }
  }

  return (
    <section className="lg-order-pickup-card">
      <h2>Pickup Pass &amp; Breakdown</h2>
      <div className="lg-order-pickup-service">
        <ServiceThumb name={order.service} className="lg-order-pickup-thumb" />
        <div>
          <span>Service</span>
          <strong>{order.service || "Service not recorded"}</strong>
        </div>
      </div>
      <dl className="lg-order-pickup-breakdown">
        <div><dt>Recorded weight</dt><dd>{weightText}</dd></div>
        <div><dt>Rate per kg</dt><dd>{peso(rate)}/kg</dd></div>
        <div><dt>Weight × rate</dt><dd>{serviceSubtotal}</dd></div>
        <div className="lg-order-pickup-addons">
          <dt>Add-ons</dt>
          <dd>
            {order.addOns?.length
              ? order.addOns.map((addOn, index) => (
                <span key={`${addOn.name}-${index}`}>
                  {addOn.price == null ? addOn.name : `${addOn.name} (${peso(addOn.price)})`}
                </span>
              ))
              : <span>None</span>}
          </dd>
        </div>
        <div className="lg-order-pickup-total">
          <dt>{hasFinalWeight ? "Final total" : "Estimated total"}</dt>
          <dd>{peso(order.total)}</dd>
        </div>
      </dl>
      <div className="lg-order-pickup-pass">
        <div>
          <span className="lg-order-pickup-pass-label">Pickup claim reference</span>
          <code>{pickupCode}</code>
        </div>
        <button type="button" className="lg-order-pickup-copy" onClick={copyPickupCode}>
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
      <p className={`lg-order-pickup-feedback${copyError ? " is-error" : ""}`} aria-live="polite">
        {copied ? "Pickup reference copied." : copyError}
      </p>
    </section>
  );
}
