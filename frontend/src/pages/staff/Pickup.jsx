import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode';
import Icon from './Icon';

const CAMERA_START_TIMEOUT_MS = 15000;
let scannerInstance = 0;

function waitForCameraStart(startPromise) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = window.setTimeout(() => {
      const error = new Error('Camera startup timed out.');
      error.name = 'CameraStartTimeoutError';
      reject(error);
    }, CAMERA_START_TIMEOUT_MS);
  });
  return Promise.race([startPromise, timeoutPromise])
    .finally(() => window.clearTimeout(timeoutId));
}

function stopPreviewTracks(scannerElement) {
  scannerElement?.querySelectorAll('video').forEach(video => {
    const stream = video.srcObject;
    if (stream && typeof stream.getTracks === 'function') {
      stream.getTracks().forEach(track => track.stop());
    }
    video.pause();
    video.srcObject = null;
  });
}

async function stopAndClearScanner(scanner, scannerElement) {
  try {
    if (scanner.getState() !== Html5QrcodeScannerState.NOT_STARTED) await scanner.stop();
  } finally {
    try {
      stopPreviewTracks(scannerElement);
      scanner.clear();
    } finally {
      scannerElement?.remove();
    }
  }
}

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
  const [cameraOn, setCameraOn] = useState(true);
  const [cameraStarting, setCameraStarting] = useState(true);
  const [cameraError, setCameraError] = useState('');
  const [imageError, setImageError] = useState('');
  const [cameraPaused, setCameraPaused] = useState(false);
  const [imageDecoding, setImageDecoding] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState('');
  const [showAllRecentReleases, setShowAllRecentReleases] = useState(false);
  const scannerRef = useRef(null);
  const scannerCleanupRef = useRef(Promise.resolve());
  const decodedRef = useRef(false);
  const cameraContainerId = `staff-pickup-qr-${useId().replace(/:/g, '')}`;
  const imageScannerId = `${cameraContainerId}-image`;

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
    setCandidate(null);
    setResult(null);
    if (!token || token.length > 256 || /^https?:\/\//i.test(token)) {
      setResult({ ok: false, result: 'invalid', message: 'Scan the customer’s active pickup QR or enter its raw token payload.' });
      return false;
    }
    if (!onVerify) {
      setCode(token);
      setResult({
        ok: false,
        result: 'unavailable',
        message: 'Token captured. QR verification requires a server-backed staff account.',
      });
      return false;
    }
    setBusyOrderId('verify');
    try {
      const order = await onVerify(token);
      setCandidate(order);
      setResult({ ok: true, result: 'verified', order, message: 'Paid order verified. Confirm the handoff to release it.' });
      return Boolean(order);
    } catch (error) {
      setCandidate(null);
      setResult({
        ok: false,
        result: error.name === 'PickupTokenUsedError' ? 'used' : 'invalid',
        order: error.name === 'PickupTokenUsedError' ? error.order : undefined,
        message: error.message || 'This pickup QR could not be verified.',
      });
      return false;
    } finally {
      setBusyOrderId('');
    }
  }, [onVerify]);

  const resumeCamera = useCallback(() => {
    const scanner = scannerRef.current?.scanner;
    decodedRef.current = false;
    if (!scanner) {
      setCameraPaused(false);
      return;
    }

    try {
      if (scanner.getState() === Html5QrcodeScannerState.PAUSED) scanner.resume();
      setCameraPaused(false);
    } catch (error) {
      console.error('Could not resume the pickup QR camera.', error);
      setCameraError('Camera scanning is paused. Reload this page, upload a saved QR image, or enter the raw token.');
      setCameraPaused(true);
    }
  }, []);

  const pauseCamera = useCallback(() => {
    decodedRef.current = true;
    const scanner = scannerRef.current?.scanner;
    if (!scanner) return;

    try {
      const state = scanner.getState();
      if (state === Html5QrcodeScannerState.SCANNING) scanner.pause(true);
      if (state === Html5QrcodeScannerState.SCANNING || state === Html5QrcodeScannerState.PAUSED) {
        setCameraPaused(true);
      }
    } catch (error) {
      console.error('Could not pause the pickup QR camera.', error);
    }
  }, []);

  const handleDecodedCode = useCallback(async rawCode => {
    const token = String(rawCode || '').trim();
    setCode(token);
    setCandidate(null);
    setResult(null);
    setImageError('');
    pauseCamera();
    const verified = await verify(token);
    if (!verified) resumeCamera();
    return verified;
  }, [pauseCamera, resumeCamera, verify]);

  async function decodeQrImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setCode('');
    setCandidate(null);
    setResult(null);
    setImageError('');
    setImageDecoding(true);
    let decoder;
    try {
      decoder = new Html5Qrcode(imageScannerId, { verbose: false });
      const decodedCode = await decoder.scanFile(file, false);
      await handleDecodedCode(decodedCode);
    } catch {
      setImageError('No QR code could be read from that image. Upload a clear image of the customer’s active pickup QR or paste its raw token.');
    } finally {
      if (decoder) {
        try {
          decoder.clear();
        } catch {
          setImageError('The QR image decoder could not be reset. Please try another image.');
        }
      }
      setImageDecoding(false);
    }
  }

  const release = useCallback(async order => {
    if (!order || busyOrderId) return;
    setBusyOrderId(order.id);
    let completed = false;
    try {
      const response = await onScan(order.token);
      setResult(response);
      setCandidate(null);
      if (response.ok) setCode('');
      completed = true;
    } catch (error) {
      setResult({ ok: false, result: 'invalid', message: error.message || 'Pickup release failed.' });
    } finally {
      setBusyOrderId('');
      if (completed) resumeCamera();
    }
  }, [busyOrderId, onScan, resumeCamera]);

  useEffect(() => {
    if (!cameraOn) return undefined;
    let cancelled = false;
    decodedRef.current = false;
    let scanner = null;
    let scannerElement = null;
    let startPromise = null;
    let startSettled = true;
    let disposePromise = null;

    function disposeScanner() {
      if (!scanner) return Promise.resolve();
      if (!disposePromise) {
        const activeScanner = scanner;
        const activeElement = scannerElement;
        const pendingStart = startPromise;
        const startWasPending = Boolean(pendingStart && !startSettled);
        const cleanup = stopAndClearScanner(activeScanner, activeElement)
          .finally(() => {
            if (scannerRef.current?.scanner === activeScanner) scannerRef.current = null;
          });
        disposePromise = cleanup.catch(error => {
          disposePromise = null;
          throw error;
        });
        if (startWasPending) {
          pendingStart.then(
            () => stopAndClearScanner(activeScanner, activeElement),
            () => stopAndClearScanner(activeScanner, activeElement),
          ).catch(error => {
            console.error('Could not finish cleaning up the pickup QR camera.', error);
          });
        }
      }
      return disposePromise;
    }

    async function startCamera() {
      setCameraError('');
      setCameraStarting(true);
      try {
        await scannerCleanupRef.current;
        if (cancelled) return;
        if (scannerRef.current) {
          await stopAndClearScanner(scannerRef.current.scanner, scannerRef.current.element);
          scannerRef.current = null;
        }
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera access is unavailable in this browser or page context.');
        }

        await new Promise(resolve => window.requestAnimationFrame(resolve));
        if (cancelled) return;

        const cameraContainer = document.getElementById(cameraContainerId);
        const scannerBounds = cameraContainer?.getBoundingClientRect();
        if (!cameraContainer?.isConnected || !scannerBounds?.width || !scannerBounds.height) {
          throw new Error('The camera preview is not visible. Try opening the pickup scanner again.');
        }

        let cameras = [];
        try {
          cameras = await waitForCameraStart(Html5Qrcode.getCameras());
        } catch {
          cameras = [];
        }
        if (cancelled) return;

        const preferredCamera = cameras.find(camera => /back|rear|environment|world/i.test(camera.label))
          || cameras[0];
        const cameraSources = [];
        if (preferredCamera?.id) cameraSources.push(preferredCamera.id);
        const alternateCamera = cameras.find(camera => camera.id !== preferredCamera?.id);
        if (alternateCamera?.id) cameraSources.push(alternateCamera.id);
        cameraSources.push({ facingMode: 'environment' }, { facingMode: 'user' });

        const scanConfig = {
          fps: 10,
          qrbox: (width, height) => {
            const size = Math.floor(Math.min(width, height) * 0.72);
            return { width: size, height: size };
          },
        };
        let lastError = null;
        for (const cameraSource of cameraSources) {
          if (cancelled) return;
          scannerElement = document.createElement('div');
          scannerElement.id = `${cameraContainerId}-run-${++scannerInstance}`;
          scannerElement.className = 'st-camera-view__instance';
          cameraContainer.appendChild(scannerElement);
          scanner = new Html5Qrcode(scannerElement.id, { verbose: false });
          scannerRef.current = { scanner, element: scannerElement };
          startSettled = false;
          try {
            startPromise = scanner.start(
              cameraSource,
              scanConfig,
              scannedCode => {
                if (cancelled || decodedRef.current) return;
                decodedRef.current = true;
                setCameraStarting(false);
                void handleDecodedCode(scannedCode).catch(error => {
                  console.error('Could not process the scanned pickup QR.', error);
                  resumeCamera();
                });
              },
              () => {},
            );
            startPromise.then(
              () => { startSettled = true; },
              () => { startSettled = true; },
            );
            await waitForCameraStart(startPromise);
            if (cancelled) {
              await disposeScanner();
              return;
            }
            if (decodedRef.current && scanner.getState() === Html5QrcodeScannerState.SCANNING) {
              pauseCamera();
            }
            setCameraStarting(false);
            return;
          } catch (error) {
            lastError = error;
            try {
              await disposeScanner();
            } catch (cleanupError) {
              console.error('Could not clean up a failed pickup QR camera attempt.', cleanupError);
            }
            scanner = null;
            scannerElement = null;
            startPromise = null;
            startSettled = true;
            disposePromise = null;
            if (['NotAllowedError', 'SecurityError', 'CameraStartTimeoutError'].includes(error?.name)) break;
          }
        }
        throw lastError || new Error('No camera could be started.');
      } catch (error) {
        const name = error?.name || '';
        const message = !window.isSecureContext
          ? 'Camera access requires HTTPS or localhost. Upload a saved QR image or enter the raw token instead.'
          : name === 'NotAllowedError' || name === 'SecurityError' || /permission|denied/i.test(error?.message || '')
          ? 'Camera permission was blocked. Allow access in your browser settings, then reload this page or upload a saved QR image.'
          : name === 'NotFoundError'
            ? 'No camera was found on this device. Upload a saved QR image or paste the raw token instead.'
            : name === 'NotReadableError'
              ? 'The camera is being used by another app. Close it there, then reload this page or upload a saved QR image.'
              : name === 'CameraStartTimeoutError'
                ? 'Camera startup took too long. The camera stream was stopped; reload this page or upload a saved QR image.'
              : !navigator.mediaDevices?.getUserMedia
                ? 'Camera access is unavailable in this browser. Upload a saved QR image or paste the raw token instead.'
                : 'Could not start the camera. Check browser permission and camera availability, then reload this page or upload a saved QR image.';
        if (!cancelled) {
          setCameraError(message);
          setCameraStarting(false);
          setCameraOn(false);
          setCameraPaused(false);
        }
      }
    }

    void startCamera();
    return () => {
      cancelled = true;
      const cleanup = disposeScanner();
      scannerCleanupRef.current = cleanup;
      void cleanup.catch(error => {
        console.error('Could not cleanly stop the pickup QR camera.', error);
      });
    };
  }, [cameraOn, cameraContainerId, handleDecodedCode, pauseCamera, resumeCamera]);

  function submitCode(event) {
    event.preventDefault();
    void handleDecodedCode(code);
  }

  const cameraActive = cameraOn && !cameraStarting && !cameraPaused;
  const cameraUnavailable = !cameraOn && Boolean(cameraError);
  const cameraStatus = cameraStarting
    ? 'Starting camera…'
    : cameraActive
      ? 'Camera is on'
      : cameraUnavailable
        ? 'Camera unavailable'
        : cameraPaused
          ? 'Camera paused'
          : 'Camera is off';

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

          <div className={`st-camera-box${cameraActive ? ' is-live' : ''}`}>
            <div id={cameraContainerId} className="st-camera-view" aria-label="Camera QR scanner" />
            <span
              className={`st-camera-status${cameraActive ? ' is-live' : ''}${cameraUnavailable ? ' is-error' : ''}`}
              aria-live="polite"
            >
              <i aria-hidden="true" />
              {cameraStatus}
            </span>
            <div className="st-camera-reticle" aria-hidden="true">
              <i /><i /><i /><i />
            </div>
            {!cameraActive && !cameraStarting && (
              <p className="st-camera-helper">
                {cameraUnavailable
                  ? 'Upload a saved QR image or enter the raw token while camera access is unavailable.'
                  : cameraPaused
                    ? 'QR captured. Confirm or cancel this pickup to continue scanning.'
                    : 'Point the customer’s active pickup QR at the camera, upload a saved QR image, or enter the raw token.'}
              </p>
            )}
          </div>

          <div className="st-scan-camera-actions">
            <button
              type="button"
              className="st-button st-button--primary st-scan-image-button"
              disabled={imageDecoding || Boolean(busyOrderId)}
              onClick={() => document.getElementById(`${imageScannerId}-input`)?.click()}
            >
              {imageDecoding ? 'Uploading QR…' : 'Upload QR'}
            </button>
          </div>
          {cameraError && <p className="st-error" role="alert">{cameraError}</p>}
          {imageError && <p className="st-error" role="alert">{imageError}</p>}
          <input
            id={`${imageScannerId}-input`}
            className="st-qr-image-input"
            type="file"
            accept="image/*"
            aria-label="Upload a customer pickup QR image"
            onChange={decodeQrImage}
          />
          <div id={imageScannerId} className="st-qr-image-decoder" aria-hidden="true" />

          <form className="st-scan-form" onSubmit={submitCode}>
            <label className="st-field">Secure pickup QR token
              <input
                autoComplete="off"
                maxLength={300}
                value={code}
                disabled={Boolean(busyOrderId)}
                onChange={event => { setCode(event.target.value); setCandidate(null); setResult(null); }}
                placeholder="Scan or paste the raw QR token"
              />
            </label>
            <button type="submit" className="st-button st-button--primary" disabled={!code.trim() || Boolean(busyOrderId)}>
              Verify token
            </button>
          </form>
          <p className="st-scan-hint">Scanning the customer’s active pickup QR fills and verifies this token automatically. You can also paste its raw payload or upload a saved QR image.</p>

          {candidateReady && (
            <div className="st-scan-result is-success" role="status">
              <b>Order verified · {liveCandidate.customer}</b>
              <span>{liveCandidate.service}{liveCandidate.weight ? ` · ${liveCandidate.weight} kg` : ''} · {formatMoney(liveCandidate.total)} · Paid</span>
              <div className="st-scan-confirm-actions">
                <button type="button" className="st-button st-button--primary" disabled={Boolean(busyOrderId)} onClick={() => release(candidate)}>
                  Release order
                </button>
                <button type="button" className="st-button" onClick={() => { setCandidate(null); setResult(null); resumeCamera(); }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          {currentResult && !candidateReady && (
            <div className={`st-scan-result ${currentResult.ok ? 'is-success' : 'is-error'}`} role="status">
              <b>{currentResult.ok ? 'Pickup complete' : currentResult.result === 'used' ? 'Pickup QR already used' : currentResult.result === 'payment_required' ? 'Payment required' : 'Pickup not released'}</b>
              <span>{currentResult.message}</span>
              {currentResult.order && (
                currentResult.ok ? (
                  <small>
                    {currentResult.order.status || 'Released'}
                    {currentResult.order.releasedAt
                      ? ` · ${new Date(currentResult.order.releasedAt).toLocaleString()}`
                      : ''}
                  </small>
                ) : (
                  <>
                    <small>#{currentResult.order.id}{currentResult.order.customer ? ` · ${currentResult.order.customer}` : ''}</small>
                    {currentResult.order.status && (
                    <small>
                      Status: {currentResult.order.status}
                      {currentResult.order.releasedAt
                        ? ` · Redeemed ${new Date(currentResult.order.releasedAt).toLocaleString()}`
                        : ''}
                    </small>
                    )}
                  </>
                )
              )}
              {currentResult.result === 'used' && (
                <button
                  type="button"
                  className="st-button"
                  onClick={() => { setCode(''); setCandidate(null); setResult(null); resumeCamera(); }}
                >
                  Clear token
                </button>
              )}
              {cameraPaused && currentResult.result !== 'used' && (
                <button
                  type="button"
                  className="st-button"
                  onClick={() => { setCode(''); setCandidate(null); setResult(null); resumeCamera(); }}
                >
                  Continue scanning
                </button>
              )}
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
