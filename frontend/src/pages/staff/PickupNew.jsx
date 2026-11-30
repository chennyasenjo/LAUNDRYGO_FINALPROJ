import { useEffect, useId, useRef, useState } from 'react';
import { Card, Table, TableButton, StatusTag } from '../../components/shared';
import { colors, typography } from '../../theme/tokens';
import { QrCode } from 'lucide-react';
import { redeemPickupQr } from '../../services/staffService.js';

export default function PickupNew({ orders = [], flash, onPickupRedeemed }) {
  const [activeTab, setActiveTab] = useState('pickups');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const tokenInput = useRef(null);
  const scannerRef = useRef(null);
  const scannerElementId = `pickup-qr-reader-${useId().replace(/:/g, '')}`;
  
  const pickupOrders = orders.filter(o => o.status === 'Ready for Pickup');
  const deliveredOrders = orders.filter(o => o.status === 'Released');
  
  const displayOrders = activeTab === 'pickups' ? pickupOrders : deliveredOrders;

  useEffect(() => {
    if (!scannerOpen) return undefined;
    let cancelled = false;
    let scanner = null;

    const handleDecodedQr = (decodedText) => {
      if (cancelled) return;
      const scannedToken = decodedText.trim();
      if (!scannedToken) return;
      setToken(scannedToken);
      setError('');
      setSuccess('QR read. Verify the pickup to release the order.');
      setScannerOpen(false);
      requestAnimationFrame(() => tokenInput.current?.focus());
    };

    const startScanner = async () => {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
        if (cancelled) return;
        scanner = new Html5Qrcode(scannerElementId, {
          verbose: false,
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          // Use the cross-browser decoder instead of the optional
          // BarcodeDetector fast path, which is missing in some browsers.
          useBarCodeDetectorIfSupported: false,
        });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 },
          handleDecodedQr,
          () => {},
        );
        if (cancelled && scanner.isScanning) {
          await scanner.stop();
          scanner.clear();
        }
      } catch (cameraError) {
        if (cancelled) return;
        const denied = cameraError?.name === 'NotAllowedError' || cameraError?.name === 'PermissionDeniedError';
        const secureContext = !window.isSecureContext;
        const message = denied
          ? 'Camera permission was denied. Allow camera access in the browser or use manual entry.'
          : secureContext
            ? 'Camera scanning needs HTTPS or localhost. Use localhost, a USB scanner, or enter the code manually.'
            : 'Could not start the camera. Check that it is available to this browser, or enter the code manually.';
        setScannerError(message);
        setError(message);
        setScannerOpen(false);
      }
    };

    startScanner();
    return () => {
      cancelled = true;
      if (scanner?.isScanning) {
        scanner.stop().then(() => scanner.clear()).catch(() => {});
      } else if (scanner) {
        scanner.clear();
      }
      if (scannerRef.current === scanner) scannerRef.current = null;
    };
  }, [scannerOpen, scannerElementId]);

  const verifyPickup = async (event) => {
    event.preventDefault();
    if (!token.trim() || busy) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const result = await redeemPickupQr(token.trim());
      const message = `${result.orderCode} released to ${result.customerName}.`;
      setSuccess(message);
      setToken('');
      await onPickupRedeemed?.();
      flash?.(message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
      tokenInput.current?.focus();
    }
  };
  
  const columns = [
    {
      key: 'id',
      header: 'Order ID',
      render: (id) => (
        <span style={{ color: colors.primary, fontWeight: typography.weight.medium, fontVariantNumeric: 'tabular-nums' }}>
          {id}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
    },
    {
      key: 'phone',
      header: 'Contact',
      render: (phone) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{phone}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (status) => <StatusTag status={status} showDot />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: () => (
        activeTab === 'pickups' ? (
          <TableButton 
            variant="primary"
            onClick={(e) => {
              e.stopPropagation();
              setError('');
              tokenInput.current?.focus();
            }}
          >
            Scan pickup QR
          </TableButton>
        ) : null
      ),
    },
  ];
  
  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: typography.weight.semibold, color: colors.text, marginBottom: '4px' }}>
          Pickup
        </h1>
        <p style={{ fontSize: typography.size.base, color: colors.textMuted }}>
          Manage pickups and deliveries
        </p>
      </div>

      <form onSubmit={verifyPickup} style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '22px', padding: '16px', background: '#fff', border: `1px solid ${colors.border}`, borderRadius: '12px' }}>
        <div style={{ flex: '1 1 280px' }}>
          <label htmlFor="pickup-qr-token" style={{ display: 'block', marginBottom: '6px', fontSize: typography.size.label, fontWeight: typography.weight.semibold, color: colors.text }}>One-time pickup code</label>
          <input ref={tokenInput} id="pickup-qr-token" value={token} onChange={(event) => { setToken(event.target.value); setError(''); setSuccess(''); }} autoComplete="off" required placeholder="Scan QR or enter the code manually" style={{ width: '100%', minHeight: '42px', padding: '0 12px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
        <button type="button" onClick={() => { setError(''); setSuccess(''); setScannerError(''); setScannerOpen(true); }} style={{ minHeight: '42px', padding: '0 16px', display: 'inline-flex', alignItems: 'center', gap: '8px', border: `1px solid ${colors.border}`, borderRadius: '8px', background: '#fff', color: colors.primary, fontWeight: typography.weight.semibold, cursor: 'pointer' }}>
          <QrCode size={17} aria-hidden="true" /> Scan with camera
        </button>
        <button type="submit" disabled={busy || !token.trim()} style={{ minHeight: '42px', padding: '0 18px', border: 0, borderRadius: '8px', background: colors.primary, color: '#fff', fontWeight: typography.weight.semibold, cursor: busy ? 'wait' : 'pointer', opacity: busy || !token.trim() ? 0.65 : 1 }}>{busy ? 'Verifying…' : 'Verify pickup'}</button>
        <p role={error ? 'alert' : 'status'} style={{ flexBasis: '100%', margin: 0, color: error ? '#b42318' : success ? '#13865c' : colors.textMuted, fontSize: typography.size.label }}>{error || success || 'Scan the customer QR with a camera or USB scanner. Successful verification releases the order once.'}</p>
      </form>

      {scannerOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="pickup-scanner-title" onClick={() => setScannerOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 80, display: 'grid', placeItems: 'center', padding: '20px', background: 'rgba(8, 25, 32, .62)' }}>
          <section onClick={event => event.stopPropagation()} style={{ width: 'min(100%, 520px)', padding: '20px', borderRadius: '16px', background: '#fff', boxShadow: '0 24px 64px rgba(7, 39, 47, .28)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '14px' }}>
              <div>
                <h2 id="pickup-scanner-title" style={{ margin: 0, color: colors.text, fontSize: '18px', fontWeight: typography.weight.semibold }}>Scan pickup QR</h2>
                <p style={{ margin: '4px 0 0', color: colors.textMuted, fontSize: typography.size.label }}>Center the customer’s one-time QR in the camera.</p>
              </div>
              <button type="button" aria-label="Close scanner" onClick={() => setScannerOpen(false)} style={{ width: '36px', height: '36px', border: `1px solid ${colors.border}`, borderRadius: '10px', background: '#fff', color: colors.textMuted, cursor: 'pointer', fontSize: '20px' }}>×</button>
            </div>
            <div id={scannerElementId} aria-label="Camera view for pickup QR scanning" style={{ overflow: 'hidden', borderRadius: '12px', background: '#10262d', minHeight: '280px' }}>
            </div>
            <p role={scannerError ? 'alert' : 'status'} style={{ margin: '12px 0 0', color: scannerError ? '#b42318' : colors.textMuted, fontSize: typography.size.label }}>
              {scannerError || 'Camera active. QR scanning does not release an order until you confirm it.'}
            </p>
            <button type="button" onClick={() => setScannerOpen(false)} style={{ marginTop: '14px', minHeight: '40px', padding: '0 14px', border: `1px solid ${colors.border}`, borderRadius: '8px', background: '#fff', color: colors.text, fontWeight: typography.weight.semibold, cursor: 'pointer' }}>Close scanner</button>
          </section>
        </div>
      )}
      
      {/* Tabs */}
      <div style={{ borderBottom: `1px solid ${colors.border}`, marginBottom: '24px', display: 'flex', gap: '24px' }}>
        {['pickups', 'deliveries'].map(tab => {
          const isActive = activeTab === tab;
          const count = tab === 'pickups' ? pickupOrders.length : deliveredOrders.length;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 0',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                fontSize: typography.size.base,
                fontWeight: typography.weight.medium,
                color: isActive ? colors.primary : colors.textMuted,
                borderBottom: isActive ? `2px solid ${colors.primary}` : '2px solid transparent',
                marginBottom: '-1px',
                textTransform: 'capitalize',
              }}
            >
              {tab}
              <span style={{ marginLeft: '8px', padding: '2px 6px', backgroundColor: isActive ? colors.primaryTint : colors.status.draft.bg, color: isActive ? colors.primary : colors.textMuted, fontSize: typography.size.label }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>
      
      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" style={{ marginBottom: '24px' }}>
        <Card>
          <div style={{ fontSize: typography.size.label, color: colors.textMuted, marginBottom: '4px' }}>Scheduled</div>
          <div style={{ fontSize: '24px', fontWeight: typography.weight.semibold, color: colors.text }}>{pickupOrders.length}</div>
        </Card>
        <Card>
          <div style={{ fontSize: typography.size.label, color: colors.textMuted, marginBottom: '4px' }}>Completed</div>
          <div style={{ fontSize: '24px', fontWeight: typography.weight.semibold, color: colors.text }}>{deliveredOrders.length}</div>
        </Card>
        <Card>
          <div style={{ fontSize: typography.size.label, color: colors.textMuted, marginBottom: '4px' }}>Remaining</div>
          <div style={{ fontSize: '24px', fontWeight: typography.weight.semibold, color: colors.text }}>{pickupOrders.length}</div>
        </Card>
      </div>
      
      {/* Table - no Card wrapper */}
      {displayOrders.length > 0 ? (
        <Table columns={columns} data={displayOrders} />
      ) : (
        <div style={{ textAlign: 'center', padding: '48px', color: colors.textMuted }}>
          <QrCode size={48} strokeWidth={1.5} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
          <p>No {activeTab} at the moment</p>
        </div>
      )}
    </div>
  );
}
