import "./DeviceFrame.css";

function DynamicIsland() {
  return (
    <span className="customer-device-dynamic-island" aria-hidden="true">
      <span className="customer-device-camera-lens" />
    </span>
  );
}

function StatusBar() {
  return (
    <div className="customer-device-statusbar" aria-hidden="true">
      <span className="customer-device-statusbar-time">9:41</span>
      <DynamicIsland />
      <svg viewBox="0 0 54 18" focusable="false">
        <path d="M1 13h3v4H1zm5-3h3v7H6zm5-3h3v10h-3z" />
        <path d="M19 6.2a10.5 10.5 0 0 1 14 0l-1.6 1.7a8.1 8.1 0 0 0-10.8 0L19 6.2Zm3.1 3.2a5.9 5.9 0 0 1 7.8 0l-1.7 1.8a3.5 3.5 0 0 0-4.4 0l-1.7-1.8Zm3.2 3.4a1.5 1.5 0 0 1 1.4 1.5 1.4 1.4 0 1 1-2.8 0 1.5 1.5 0 0 1 1.4-1.5Z" />
        <rect x="38" y="4" width="13" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M52 7.5h1.5v4H52zM40 6h9v7h-9z" />
      </svg>
    </div>
  );
}

export default function DeviceFrame({ children, mode = "customer", enabled = true }) {
  const frameMode = enabled ? `customer-device-showcase--${mode}` : "customer-device-showcase--plain";

  return (
    <div className={`customer-device-showcase ${frameMode}`}>
      <div className="customer-device-backdrop" aria-hidden="true" />
      <div className="customer-device-chassis">
        {enabled && (
          <>
            <span className="customer-device-side-button customer-device-side-button--action" aria-hidden="true" />
            <span className="customer-device-side-button customer-device-side-button--volume-up" aria-hidden="true" />
            <span className="customer-device-side-button customer-device-side-button--volume-down" aria-hidden="true" />
            <span className="customer-device-side-button customer-device-side-button--power" aria-hidden="true" />
          </>
        )}
        <div className="customer-device-bezel">
          <div className="customer-device-screen">
            {enabled && mode !== "customer" && <StatusBar />}
            {enabled && mode === "customer" && <DynamicIsland />}
            <div className="customer-device-viewport">{children}</div>
            {enabled && <div className="customer-device-home-indicator" aria-hidden="true" />}
          </div>
        </div>
      </div>
    </div>
  );
}
