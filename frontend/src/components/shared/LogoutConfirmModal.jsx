import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./LogoutConfirmModal.css";

export default function LogoutConfirmModal({
  open,
  pending = false,
  error = "",
  title = "Log out of LaundryGo?",
  message = "You'll need to sign back in to access your account.",
  onCancel,
  onConfirm,
}) {
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !pending) {
        event.preventDefault();
        onCancelRef.current?.();
        return;
      }

      if (event.key === "Tab") {
        if (event.shiftKey && document.activeElement === cancelRef.current) {
          event.preventDefault();
          confirmRef.current?.focus();
        } else if (!event.shiftKey && document.activeElement === confirmRef.current) {
          event.preventDefault();
          cancelRef.current?.focus();
        }
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    cancelRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open, pending]);

  if (!open) return null;

  const closeFromBackdrop = (event) => {
    if (event.target === event.currentTarget && !pending) onCancel?.();
  };

  return createPortal(
    <div className="logout-confirm-backdrop" onMouseDown={closeFromBackdrop}>
      <section
        className="logout-confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-confirm-title"
        aria-describedby="logout-confirm-message"
        aria-busy={pending}
      >
        <div className="logout-confirm-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M10 17l5-5-5-5M15 12H3m9-8h5a4 4 0 014 4v8a4 4 0 01-4 4h-5" />
          </svg>
        </div>
        <h2 id="logout-confirm-title">{title}</h2>
        <p id="logout-confirm-message">{message}</p>
        {error && <p className="logout-confirm-error" role="alert">{error}</p>}
        <div className="logout-confirm-actions">
          <button
            ref={cancelRef}
            type="button"
            className="logout-confirm-cancel"
            onClick={onCancel}
            disabled={pending}
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            className="logout-confirm-submit"
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? "Logging out…" : "Log out"}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
