import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';

function parsePickupCode(rawCode) {
  const code = String(rawCode || '').trim();
  const idPattern = /^(?:LG|WI)-[A-Z0-9]{3,30}$/i;
  if (idPattern.test(code)) return code.toUpperCase();

  try {
    const url = new URL(code);
    const match = url.pathname.match(/^\/orders\/((?:LG|WI)-[A-Z0-9]{3,30})\/?$/i);
    if (url.origin === window.location.origin && match) return match[1].toUpperCase();
  } catch {
    return null;
  }
  return null;
}

function formatTime(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return 'Time unavailable';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatMoney(value) {
  return `₱${Number(value || 0).toFixed(2)}`;
}

export default function Pickup({ onScan, orders = [], embedded = false }) {
  const [code, setCode] = useState('');
  const [candidate, setCandidate] = useState(null);
  const [result, setResult] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');
  const videoRef = useRef(null);

  const readyOrders = useMemo(() => orders
    .filter(order => order.status === 'Ready for Pickup' && order.payment?.state === 'paid')
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)),
  [orders]);
  const recentReleases = useMemo(() => orders
    .filter(order => order.status === 'Released' && order.releasedAt)
    .sort((a, b) => new Date(b.releasedAt) - new Date(a.releasedAt))
    .slice(0, 5),
  [orders]);
  const liveCandidate = candidate
    ? orders.find(order => order.id === candidate.id)
    : null;
  const candidateChanged = candidate && liveCandidate?.updatedAt !== candidate.updatedAt;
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

  const verify = useCallback(rawCode => {
    const id = parsePickupCode(rawCode);
    if (!id) {
      setCandidate(null);
      setResult({ ok: false, result: 'invalid', message: 'Enter a valid LaundryGo pickup QR code or order ID.' });
      return;
    }

    const order = orders.find(item => item.id.toUpperCase() === id);
    if (!order) {
      setCandidate(null);
      setResult({ ok: false, result: 'invalid', message: 'This code is not linked to an order.' });
      return;
    }
    if (order.status === 'Released') {
      setCandidate(null);
      setResult({ ok: false, result: 'used', order, message: 'This order has already been released.' });
      return;
    }
    if (order.status !== 'Ready for Pickup') {
      setCandidate(null);
      setResult({ ok: false, result: 'not_ready', order, message: `This order is currently ${order.status}.` });
      return;
    }
    if (order.payment?.state !== 'paid') {
      setCandidate(null);
      setResult({ ok: false, result: 'payment_required', order, message: 'Payment must be confirmed before pickup.' });
      return;
    }

    setCandidate(order);
    setResult({ ok: true, result: 'verified', order, message: 'Paid order verified. Confirm the handoff to release it.' });
  }, [orders]);

  const release = useCallback(order => {
    if (!order || busyOrderId) return;
    setBusyOrderId(order.id);
    const response = onScan(order.id);
    setResult(response);
    setCandidate(null);
    if (response.ok) setCode('');
    setBusyOrderId('');
  }, [busyOrderId, onScan]);

  useEffect(() => {
    if (!cameraOn) return undefined;
    let stream;
    let frame;
    let cancelled = false;
    const video = videoRef.current;

    async function startCamera() {
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera QR scanning is not supported in this browser. Enter the code below.');
        setCameraOn(false);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const scanFrame = async () => {
          if (cancelled) return;
          try {
            const codes = await detector.detect(video);
            if (codes[0]?.rawValue) {
              const scannedCode = codes[0].rawValue;
              setCode(scannedCode);
              setCameraOn(false);
              verify(scannedCode);
              return;
            }
          } catch {
            setCameraError('Could not read the QR code. Keep it in frame or enter the code manually.');
          }
          frame = requestAnimationFrame(scanFrame);
        };
        scanFrame();
      } catch {
        setCameraError('Camera access was unavailable. Enter the order code manually.');
        setCameraOn(false);
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track => track.stop());
      if (video) video.srcObject = null;
    };
  }, [cameraOn, verify]);

  function submitCode(event) {
    event.preventDefault();
    verify(code);
  }

  return (
    <section className={`st-page st-scan-page${embedded ? ' st-scan-page--embedded' : ''}`}>
      {!embedded && <header className="st-page-heading">
        <div>
          <p className="st-eyebrow">ORDER HANDOFF</p>
          <p className="st-scan-intro" aria-live="polite">
            {readyOrders.length
              ? `${readyOrders.length} ${readyOrders.length === 1 ? 'order is' : 'orders are'} ready for pickup · scan a code or release from the list`
              : 'No paid orders are currently ready for pickup.'}
          </p>
        </div>
      </header>}

      <div className="st-scan-layout">
        <section className="st-card st-scanner">
          <div className="st-scan-title">
            <div><h2>Verify pickup QR</h2><p>Only paid orders at “Ready for Pickup” can be released.</p></div>
            <Icon name="scan" size={22} />
          </div>

          <div className="st-camera-box">
            {cameraOn && <video className="st-camera-view" ref={videoRef} muted playsInline aria-label="Camera QR scanner" />}
            <div className="st-camera-frame" aria-hidden="true" />
            {!cameraOn && <p>Use the camera or enter a pickup code below.</p>}
          </div>
          {cameraError && <p className="st-error" role="status">{cameraError}</p>}

          <div className="st-scan-camera-actions">
            <button
              type="button"
              className="st-button"
              onClick={() => { setCameraError(''); setCameraOn(value => !value); }}
            >
              {cameraOn ? 'Stop camera' : 'Use camera'}
            </button>
          </div>

          <form className="st-scan-form" onSubmit={submitCode}>
            <label className="st-field">QR code or order ID
              <input
                autoComplete="off"
                maxLength={300}
                value={code}
                onChange={event => { setCode(event.target.value); setCandidate(null); setResult(null); }}
                placeholder="Scan or enter a pickup code"
              />
            </label>
            <button type="submit" className="st-button st-button--primary" disabled={!code.trim()}>
              Verify
            </button>
          </form>
          <p className="st-scan-hint">Accepts a LaundryGo pickup code or order link.</p>

          {candidateReady && (
            <div className="st-scan-result is-success" role="status">
              <b>Order verified · {liveCandidate.customer}</b>
              <span>{liveCandidate.service}{liveCandidate.weight ? ` · ${liveCandidate.weight} kg` : ''} · {formatMoney(liveCandidate.total)} · Paid</span>
              <div className="st-scan-confirm-actions">
                <button type="button" className="st-button st-button--primary" disabled={Boolean(busyOrderId)} onClick={() => release(liveCandidate)}>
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
                  <article className="st-scan-order" key={order.id}>
                    <div className="st-scan-order-info">
                      <b>#{order.id} · {order.customer}</b>
                      <span>{formatMoney(order.total)} · Paid</span>
                      <small>{order.service}{order.weight ? ` · ${order.weight} kg` : ''}</small>
                    </div>
                    <button
                      type="button"
                      className="st-button st-button--primary st-button--small"
                      disabled={Boolean(busyOrderId)}
                      onClick={() => release(order)}
                    >
                      Release
                    </button>
                  </article>
                ))}
              </div>
            ) : <p className="st-empty-message">Paid orders marked ready will appear here.</p>}
          </section>

          <section className="st-card st-scan-list">
            <div className="st-scan-list-heading"><h2>Recent scans</h2></div>
            {recentReleases.length ? (
              <div className="st-scan-orders">
                {recentReleases.map(order => (
                  <article className="st-scan-order st-scan-order--released" key={order.id}>
                    <div className="st-scan-order-info">
                      <b>#{order.id} · {order.customer}</b>
                      <span>{formatTime(order.releasedAt)}</span>
                    </div>
                    <span className="st-scan-released">Released</span>
                  </article>
                ))}
              </div>
            ) : <p className="st-empty-message">Released orders will appear here.</p>}
          </section>
        </div>
      </div>
    </section>
  );
}
