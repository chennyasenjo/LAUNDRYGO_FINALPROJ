import { useEffect, useState } from "react";

export default function LiveUpdateToast() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    let timer;
    const showUpdate = event => {
      const notification = event.detail;
      if (!notification) return;
      setMessage(notification.title || notification.message || "An order was updated.");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(""), 3200);
    };
    window.addEventListener("lg-notification-arrived", showUpdate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("lg-notification-arrived", showUpdate);
    };
  }, []);

  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        right: 20,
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
      }}
    >
      {message}
    </div>
  );
}
