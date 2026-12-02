import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import Icon from './Icon';

let scannerInstance = 0;

function formatTime(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return 'Time unavailable';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatMoney(value) {
  return `₱${Number(value || 0).toFixed(2)}`;
}

export default function Pickup({ onScan, onVerify, orders = [], embedded = false }) {
  const [code, setCode] = useState('');
  const [candidate, setCandidate] = useState(null);
  const [result, setResult] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');
  const [showAllRecentReleases, setShowAllRecentReleases] = useState(false);
  const scannerRef = useRef(null);
  const scannerId = useRef(`staff-pickup-qr-${++scannerInstance}`).current;

  const readyOrders = useMemo(() => orders
    .filter(order => order.status === 'Ready for Pickup' && order.payment?.state === 'paid')
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)),
  [orders]);
  const recentReleases = useMemo(() => orders
    .filter(order => order.status === 'Released' && order.releasedAt)
    .sort((a, b) => new Date(b.releasedAt) - new Date(a.releasedAt)),
  [orders]);
  const visibleRecentReleases = showAllRecentReleases
    ? recentReleases
    : recentReleases.slice(0, 5);
  const liveCandidate = candidate
    ? orders.find(order => order.id === candidate.id)
    : null;
  const candidateChanged = candidate && liveCandidate
    && (liveCandidate.status !== candidate.status || liveCandidate.payment?.state !== candidate.payment?.state);
  const candidateReady = Boolean(
    candidate
    && liveCandidate
    && !candidateChanged
    && liveCandidate.status === 'Ready for Pickup'
    && liveCandidate.payment?.state === 'paid'
  );
  const currentResult = candidate && !candidateReady
    ? {
      ok: false,
      result: liveCandidate?.status === 'Released' ? 'used' : 'not_ready',
      order: liveCandidate || candidate,
      message: !liveCandidate
        ? 'This order is no longer available.'
        : candidateChanged
          ? 'This order changed after it was scanned. Scan it again to verify the latest information.'
          : liveCandidate.status === 'Released'
            ? 'This order has already been released.'
            : `This order is now ${liveCandidate.status}.`,
    }
    : result;

  const verify = useCallback(async rawCode => {
    const token = String(rawCode || '').trim();
    if (!token || token.length > 256 || /^https?:\/\//i.test(token)) {
      setCandidate(null);
      setResult({ ok: false, result: 'invalid', message: 'Scan or enter the secure pickup QR token shown on the customer order.' });
      return;
    }
    setBusyOrderId('verify');
    try {
      const order = await onVerify(token);
      setCandidate(order);
      setResult({ ok: true, result: 'verified', order, message: 'Paid order verified. Confirm the handoff to release it.' });
    } catch (error) {
      setCandidate(null);
      setResult({ ok: false, result: 'invalid', message: error.message || 'This pickup QR could not be verified.' });
    } finally {
      setBusyOrderId('');
    }
  }, [onVerify]);

  const release = useCallback(async order => {
    if (!order || busyOrderId) return;
    setBusyOrderId(order.id);
    try {
      const response = await onScan(order.token);
      setResult(response);
      setCandidate(null);
      if (response.ok) setCode('');
    } catch (error) {
      setResult({ ok: false, result: 'invalid', message: error.message || 'Pickup release failed.' });
    } finally {
      setBusyOrderId('');
    }
  }, [busyOrderId, onScan]);

  useEffect(() => {
    if (!cameraOn) return undefined;
    let cancelled = false;
    let decoded = false;
    let scanner;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is unavailable. Open LaundryGo over HTTPS or localhost, then enter the pickup code manually.');
        setCameraOn(false);
        return;
      }
      try {
        scanner = new Html5Qrcode(scannerId, { verbose: false });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            aspectRatio: 1.777,
            qrbox: (width, height) => {
              const size = Math.floor(Math.min(width, height) * 0.72);
              return { width: size, height: size };
            },
          },
          scannedCode => {
            if (cancelled || decoded) return;
            decoded = true;
            setCode(scannedCode);
            setCameraOn(false);
            void verify(scannedCode);
          },
          () => {},
        );
        if (cancelled) await scanner.stop();
      } catch (error) {
        const name = error?.name || '';
        const message = name === 'NotAllowedError' || /permission|denied/i.test(error?.message || '')
          ? 'Camera permission was blocked. Allow camera access for this site, then try again.'
          : name === 'NotFoundError'
            ? 'No camera was found on this device. Enter the pickup code manually.'
            : name === 'NotReadableError'
              ? 'The camera is being used by another app. Close it there and try again.'
              : 'Could not start the camera. Check browser permission and use HTTPS or localhost.';
        setCameraError(message);
        setCameraOn(false);
      }
    }

    setCameraError('');
    void startCamera();
    return () => {
      cancelled = true;
      const activeScanner = scannerRef.current;
      scannerRef.current = null;
      if (activeScanner) {
        const stop = activeScanner.isScanning ? activeScanner.stop() : Promise.resolve();
        void stop.then(() => activeScanner.clear()).catch(() => {});
      }
    };
  }, [cameraOn, scannerId, verify]);

  function submitCode(event) {
    event.preventDefault();
    verify(code);
  }

  return (
    <section className={`st-page st-scan-page${embedded ? ' st-scan-page--embedded' : ''}`}>
      {!embedded && <p className="st-scan-intro" aria-live="polite">
        {readyOrders.length
          ? `${readyOrders.length} ${readyOrders.length === 1 ? 'order is' : 'orders are'} ready for pickup · scan a code or release from the list`
          : 'No paid orders are currently ready for pickup.'}
      </p>}

      <div className="st-scan-layout">
        <section className="st-card st-scanner">
          <div className="st-scan-title">
            <div><h2>Verify pickup QR</h2><p>Only paid orders at "Ready for Pickup" can be released.</p></div>
            <Icon name="scan" size={22} />
          </div>

          <div className={`st-camera-box${cameraOn ? ' is-live' : ''}`}>
            {cameraOn && <div id={scannerId} className="st-camera-view" aria-label="Camera QR scanner" />}
            <span className={`st-camera-status${cameraOn ? ' is-live' : ''}`} aria-live="polite">
              <i aria-hidden="true" />
              {cameraOn ? 'Camera is on' : 'Camera is off'}
            </span>
            <div className="st-camera-reticle" aria-hidden="true">
              <i /><i /><i /><i />
            </div>
            <p className="st-camera-helper">
              {cameraOn
                ? 'Center the pickup QR within the guide to scan.'
                : 'Enable the camera or enter your secure pickup token below.'}
            </p>
          </div>
          {cameraError && <p className="st-error" role="status">{cameraError}</p>}

          <div className="st-scan-camera-actions">
            <button
              type="button"
              className="st-button st-button--primary st-scan-camera-button"
              onClick={() => { setCameraError(''); setCameraOn(value => !value); }}
            >
              {cameraOn ? 'Stop camera' : 'Use camera'}
            </button>
          </div>

          <form className="st-scan-form" onSubmit={submitCode}>
            <label className="st-field">Secure pickup QR token
              <input
                autoComplete="off"
                maxLength={300}
                value={code}
                onChange={event => { setCode(event.target.value); setCandidate(null); setResult(null); }}
                placeholder="Scan or enter a pickup code"
              />
            </label>
            <button type="submit" className="st-button st-button--primary" disabled={!code.trim() || Boolean(busyOrderId)}>
              Verify
            </button>
          </form>
          <p className="st-scan-hint">Only the active secure QR displayed on the customer order can be redeemed.</p>

          {candidateReady && (
            <div className="st-scan-result is-success" role="status">
              <b>Order verified · {liveCandidate.customer}</b>
              <span>{liveCandidate.service}{liveCandidate.weight ? ` · ${liveCandidate.weight} kg` : ''} · {formatMoney(liveCandidate.total)} · Paid</span>
              <div className="st-scan-confirm-actions">
                <button type="button" className="st-button st-button--primary" disabled={Boolean(busyOrderId)} onClick={() => release(candidate)}>
                  Release order
                </button>
                <button type="button" className="st-button" onClick={() => { setCandidate(null); setResult(null); }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          {currentResult && !candidateReady && (
            <div className={`st-scan-result ${currentResult.ok ? 'is-success' : 'is-error'}`} role="status">
              <b>{currentResult.ok ? 'Pickup complete' : currentResult.result === 'payment_required' ? 'Payment required' : 'Pickup not released'}</b>
              <span>{currentResult.message}</span>
              {currentResult.order && <small>#{currentResult.order.id} · {currentResult.order.customer}</small>}
            </div>
          )}
        </section>

        <div className="st-scan-side">
          <section className="st-card st-scan-list">
            <div className="st-scan-list-heading">
              <h2>Ready for pickup</h2>
              <span>{readyOrders.length}</span>
            </div>
            {readyOrders.length ? (
              <div className="st-scan-orders">
                {readyOrders.map(order => (
                  <article className="st-scan-order st-scan-order--ready" key={order.id}>
                    <div className="st-scan-order-heading">
                      <div className="st-scan-order-info">
                        <span className="st-scan-order-label">Order reference</span>
                        <b>#{order.id}</b>
                      </div>
                      <span className="st-scan-paid">Paid</span>
                    </div>
                    <div className="st-scan-order-details">
                      <div className="st-scan-order-info">
                        <b>{order.customer}</b>
                        <span>{order.service}{order.weight ? ` · ${order.weight} kg` : ''}</span>
                      </div>
                      <strong>{formatMoney(order.total)}</strong>
                    </div>
                    <p className="st-scan-order-action">Scan customer QR to release</p>
                  </article>
                ))}
              </div>
            ) : <p className="st-empty-message st-scan-empty">Paid orders marked ready will appear here.</p>}
          </section>

          <section className="st-card st-scan-list">
            <div className="st-scan-list-heading">
              <h2>Recent scans</h2>
              <span className="st-scan-count">{recentReleases.length}</span>
            </div>
            {recentReleases.length ? (
              <>
                <div className="st-scan-orders st-scan-orders--timeline">
                  {visibleRecentReleases.map(order => (
                    <article className="st-scan-order st-scan-order--released st-scan-timeline-item" key={order.id}>
                      <i className="st-scan-timeline-dot" aria-hidden="true" />
                      <div className="st-scan-timeline-content">
                        <div className="st-scan-timeline-heading">
                          <b>#{order.id}</b>
                          <time dateTime={order.releasedAt}>{formatTime(order.releasedAt)}</time>
                        </div>
                        <strong>{order.customer}</strong>
                        <span>{order.service}{order.weight ? ` · ${order.weight} kg` : ''}</span>
                      </div>
                      <span className="st-scan-released">Released</span>
                    </article>
                  ))}
                </div>
                {recentReleases.length > 5 && (
                  <button
                    type="button"
                    className="st-scan-see-more"
                    aria-expanded={showAllRecentReleases}
                    onClick={() => setShowAllRecentReleases(value => !value)}
                  >
                    {showAllRecentReleases ? 'See less' : 'See more'}
                  </button>
                )}
              </>
            ) : <p className="st-empty-message st-scan-empty">Released orders will appear here.</p>}
          </section>
        </div>
      </div>
    </section>
  );
}
