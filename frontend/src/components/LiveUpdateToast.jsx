import { useEffect, useState } from "react";

export default function LiveUpdateToast({ suppress = false }) {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (suppress) {
      setMessage("");
      return undefined;
    }
    let timer;
    const showUpdate = event => {
      const notification = event.detail;
      if (!notification || suppress) return;
      setMessage(notification.title || notification.message || "An order was updated.");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(""), 3200);
    };
    window.addEventListener("lg-notification-arrived", showUpdate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("lg-notification-arrived", showUpdate);
    };
  }, [suppress]);

  if (!message || suppress) return null;
  return (
    <div
      className="lg-live-update-toast"
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        left: "50%",
        bottom: 20,
        zIndex: 110,
        maxWidth: "min(360px, calc(100vw - 40px))",
        padding: "12px 16px",
        borderRadius: 12,
        background: "#0f766e",
        color: "#fff",
        boxShadow: "0 8px 24px rgba(15, 42, 67, 0.2)",
        fontSize: 14,
        fontWeight: 600,
        transform: "translateX(-50%)",
      }}
    >
      {message}
    </div>
  );
}
