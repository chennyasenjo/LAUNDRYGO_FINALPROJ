import { useEffect, useRef, useState } from "react";

export default function PaymentReferenceCallout({ reference, senderPhone, note }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const copyTimer = useRef(null);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  async function copyReference() {
    setCopyError("");
    if (!navigator.clipboard?.writeText) {
      setCopied(false);
      setCopyError("Clipboard access is unavailable. Please copy the reference manually.");
      return;
    }

    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setCopyError("Could not copy the reference. Please copy it manually.");
    }
  }

  return (
    <aside className="payment-reference-callout" aria-label="Customer-submitted GCash reference">
      <div className="payment-reference-heading">
        <div>
          <span className="payment-reference-eyebrow">GCash reference number</span>
          <code className="payment-reference-value">{reference}</code>
        </div>
        <button
          type="button"
          className="payment-reference-copy"
          aria-label={copied ? "GCash reference copied" : "Copy GCash reference number"}
          onClick={copyReference}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {(senderPhone || note) && (
        <dl className="payment-reference-meta">
          {senderPhone && <div><dt>Sender phone</dt><dd>{senderPhone}</dd></div>}
          {note && <div><dt>Submission note</dt><dd>{note}</dd></div>}
        </dl>
      )}
      <span className="payment-reference-feedback" aria-live="polite">
        {copied ? "Reference copied." : copyError}
      </span>
    </aside>
  );
}
