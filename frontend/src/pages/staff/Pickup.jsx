import React, { useEffect, useRef, useState } from 'react';
import StaffAreaHeader from './StaffAreaHeader';
import Icon from './Icon';

export default function Pickup({ onScan, scanHistory = [], orders = [], onNotifications, onProfile }) {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraMessage, setCameraMessage] = useState('');
  const videoRef = useRef(null);
  const onScanRef = useRef(onScan);
  useEffect(() => { onScanRef.current = onScan; }, [onScan]);

  useEffect(() => {
    if (!cameraOn) return undefined;
    let stream;
    let frame;
    let stopped = false;
    const start = async () => {
      if (!('BarcodeDetector' in window)) { setCameraMessage('QR camera scanning is unavailable in this browser. Enter the order ID below.'); setCameraOn(false); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stopped) { stream.getTracks().forEach(track => track.stop()); return; }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const scanFrame = async () => {
          if (stopped || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) { const value = codes[0].rawValue; setCode(value); setResult(onScanRef.current(value)); setCameraOn(false); return; }
          } catch { /* Continue scanning while the camera is active. */ }
          frame = requestAnimationFrame(scanFrame);
        };
        scanFrame();
      } catch { setCameraMessage('Camera access was unavailable. Enter the order ID below.'); setCameraOn(false); }
    };
    start();
    return () => { stopped = true; cancelAnimationFrame(frame); stream?.getTracks().forEach(track => track.stop()); };
  }, [cameraOn]);

  const scan = event => { event.preventDefault(); setResult(onScanRef.current(code)); };
  
  return (
    <div className="pickup-page staff-pickup-improved">
      <StaffAreaHeader 
        title="Pickup" 
        subtitle="Verify and release customer orders" 
        onNotifications={onNotifications} 
        onProfile={onProfile}
      />
      
      <div className="pickup-content">
        <div className="pickup-ready-banner">
          <span><Icon name="package" size={17}/></span>
          <div>
            <b>{orders.filter(order => order.status === 'Ready for Pickup').length} orders ready</b>
            <small>Confirm payment and customer details before release.</small>
          </div>
          <button onClick={() => {
            const first = orders.find(order => order.status === 'Ready for Pickup');
            if(first) { setCode(first.id); setResult(null); }
          }}>
            <Icon name="arrow" size={13} /> Use ready order
          </button>
        </div>
        
        <div className="pickup-grid-layout">
          <section className="panel pickup-scanner">
            <div className="pickup-scanner-header">
              <span className="pickup-icon"><Icon name="pickup" size={23}/></span>
              <div>
                <h2>Scan pickup QR</h2>
                <p>Scan the customer's order QR or enter the order ID below.</p>
              </div>
            </div>
            
            <div className={`qr-camera-placeholder ${cameraOn ? 'camera-active' : ''}`}>
              {cameraOn ? (
                <video ref={videoRef} muted playsInline/>
              ) : (
                <>
                  <span><Icon name="pickup" size={48}/></span>
                  <small>Camera scanner</small>
                </>
              )}
            </div>
            
            <button 
              className="button button-secondary camera-toggle" 
              onClick={() => { setCameraMessage(''); setCameraOn(current => !current); }}
            >
              <Icon name={cameraOn ? 'close' : 'pickup'} size={15}/>
              {cameraOn ? ' Stop camera' : ' Start camera scan'}
            </button>
            
            {cameraMessage && <p className="camera-message" role="status">{cameraMessage}</p>}
            
            <form onSubmit={scan}>
              <label htmlFor="pickup-code">QR code or order ID</label>
              <div className="pickup-code-row">
                <input 
                  id="pickup-code" 
                  value={code} 
                  onChange={event => setCode(event.target.value)} 
                  placeholder="Enter order ID" 
                  required
                />
                <button className="button button-primary">
                  <Icon name="search" size={14}/> Verify pickup
                </button>
              </div>
            </form>
            
            {result && (
              <div className={`pickup-result ${result.result}`} role="status">
                <b>
                  {result.result === 'valid' ? 'Pickup verified' : 
                   result.result === 'used' ? 'Already released' : 
                   result.result === 'payment_required' ? 'Payment required' : 
                   result.result === 'not_ready' ? 'Order not ready' : 'Invalid QR'}
                </b>
                <span>{result.message}</span>
                {result.order && (
                  <div className="pickup-order-summary">
                    <span>Customer<b>{result.order.name}</b></span>
                    <span>Order<b>{result.order.id}</b></span>
                    <span>Service<b>{result.order.service}</b></span>
                  </div>
                )}
                {result.result === 'payment_required' && (
                  <div className="pickup-payment">
                    <label>
                      Payment received via
                      <select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value)}>
                        <option>Cash</option>
                        <option>GCash</option>
                        <option>Maya</option>
                      </select>
                    </label>
                    <button 
                      className="button button-primary" 
                      onClick={() => setResult(onScanRef.current(code, paymentMethod, true))}
                    >
                      <Icon name="check" size={14}/> Confirm payment &amp; release
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
          
          <section className="panel pickup-history">
            <div className="pickup-section-title">
              <span className="pickup-history-icon"><Icon name="clock" size={16}/></span>
              <div>
                <h2>Recent scans</h2>
                <p>Pickup release and QR scan history</p>
              </div>
            </div>
            
            {scanHistory.length ? (
              scanHistory.map(item => (
                <div className="pickup-history-row" key={item.id}>
                  <span className={`pickup-history-check ${item.result === 'valid' ? '' : 'scan-failed'}`}>
                    <Icon name={item.result === 'valid' ? 'check' : 'close'} size={15}/>
                  </span>
                  <span>
                    <b>{item.orderId || item.id}</b>
                    <small>{item.name} | {item.time}</small>
                  </span>
                  <em className={item.result === 'valid' ? '' : 'scan-failed-text'}>
                    {item.result.replaceAll('_', ' ').replaceAll('-', ' ')}
                  </em>
                </div>
              ))
            ) : (
              <div className="pickup-history-empty">
                <Icon name="clock" size={32} />
                <p>No pickup scans yet.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
