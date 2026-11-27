import React, { useMemo, useState } from 'react';
import { PageHeading, StatusPill } from './StaffUi';
import StaffAreaHeader from './StaffAreaHeader';
import Icon from './Icon';

const tabs = [
  { key: 'Pending', label: 'Pending' }, { key: 'Accepted', label: 'Accepted' }, { key: 'Processing', label: 'Processing' },
  { key: 'Ready', label: 'Ready' }, { key: 'Completed', label: 'Completed' }, { key: 'Rejected', label: 'Rejected' },
];
const stages = ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding', 'Ready for Pickup', 'Released'];

export default function Queue({ orders, query, setQuery, setSelected, openWalkIn, updateOrder, go, flash, onNotifications, onProfile }) {
  const [tab, setTab] = useState('Pending');
  const [rejectTarget, setRejectTarget] = useState(null);
  const matching = useMemo(() => orders.filter(order => `${order.id} ${order.name} ${order.service}`.toLowerCase().includes(query.toLowerCase())), [orders, query]);
  const visible = tab === 'All' ? matching : matching.filter(order => order.status === tab);
  const count = status => orders.filter(order => order.status === status).length;

  return <div className="orders-page">
    <StaffAreaHeader title="Laundry Orders" subtitle={`${orders.length} bookings`} action="New" onAction={openWalkIn} onNotifications={onNotifications} onProfile={onProfile}/>
    <div className="orders-desktop-heading"><PageHeading eyebrow="ORDER WORKSPACE" title="Laundry Orders" subtitle="Review bookings and keep every order moving." action={<button className="button button-primary" onClick={openWalkIn}><Icon name="plus" size={15}/> New Walk-in Order</button>}/></div>
    <div className="orders-content">
      <label className="orders-search"><Icon name="search" size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search ID or customer name..."/></label>
      <div className="orders-status-tabs">{tabs.map(item=><button key={item.key} className={tab===item.key?'selected':''} onClick={()=>setTab(item.key)}>{item.label}{count(item.key)>0&&<i>{count(item.key)}</i>}</button>)}</div>
      <div className="orders-card-list">{visible.map(order=><OrderCard key={order.id} order={order} onDetails={()=>setSelected(order)} onAdvance={changes=>updateOrder(order.id,changes)} onReject={()=>setRejectTarget(order)} onAccept={()=>updateOrder(order.id,{status:'Accepted',stage:'Received'})} onRelease={()=>go('pickup')}/>)}</div>
      {visible.length===0&&<div className="orders-empty">No {tab.toLowerCase()} bookings found.</div>}
    </div>
    <button className="orders-fab" onClick={openWalkIn} aria-label="New walk-in order"><Icon name="plus" size={22}/></button>
    {rejectTarget&&<RejectOrder order={rejectTarget} onCancel={()=>setRejectTarget(null)} onConfirm={reason=>{updateOrder(rejectTarget.id,{status:'Rejected',rejectReason:reason});setRejectTarget(null);}}/>}
  </div>;
}

function OrderCard({ order, onDetails, onAdvance, onReject, onAccept, onRelease }) {
  const currentIndex = Math.max(0, stages.indexOf(order.stage));
  const isPending = order.status==='Pending';
  const isReady = order.status==='Ready';
  const isCompleted = order.status==='Completed';
  const requiresCounterStep = ['Received','Weighed'].includes(order.stage)&&['Accepted','Processing'].includes(order.status);
  const nextStage = stages[Math.min(currentIndex+1,stages.length-1)];
  const advance = () => onAdvance({stage:nextStage,status:nextStage==='Ready for Pickup'?'Ready':nextStage==='Released'?'Completed':'Processing'});
  const shownStatus = isPending?'Pending Approval':isReady?'Ready for Pickup':order.status==='Accepted'?'Received':order.status;
  const note = isPending?'New booking: review and accept it to begin processing.':isCompleted?'Laundry released successfully; order completed.':isReady?'Laundry is ready and waiting for pickup. Scan the QR to release.':order.stage==='Received'?'Order received; confirm the weight before processing.':`${order.stage} is in progress.`;
  return <article className="order-design-card">
    <div className="order-design-head"><div><b className="order-design-id">#{order.id}</b><span>{order.name}</span></div><StatusPill status={shownStatus}/></div>
    <div className="order-design-info"><span><Icon name="package" size={13}/>{order.service}</span><span><Icon name="weight" size={13}/>{order.weight}</span><span><Icon name="calendar" size={13}/>{order.time}</span><strong>{'\u20b1'}{order.total}<small> | {order.pay}</small></strong></div>
    {(isCompleted||isReady)&&order.pay!=='Unpaid'&&<div className={`order-payment-note ${isCompleted?'success':''}`}><Icon name="check" size={13}/>{order.pay==='Paid'?'Payment complete':`Paid via ${order.pay}`}</div>}
    {!isPending&&<div className={`order-stage-note ${isReady||isCompleted?'success':''}`}><span><Icon name={isReady?'clock':'check'} size={14}/></span><p>{note}</p></div>}
    {!isPending&&<div className={`order-stage-grid ${isCompleted?'all-complete':''}`}>{stages.map((stage,index)=><div className={`order-stage ${index<currentIndex?'complete':''} ${index===currentIndex?'current':''}`} key={stage}><span>{index<currentIndex||isCompleted?<Icon name="check" size={11}/>:null}</span><small>{stage==='Ready for Pickup'?<>Ready for<br/>Pickup</>:stage}</small></div>)}</div>}
    <div className={`order-design-actions ${isPending?'pending-actions':''} ${isReady?'ready-actions':''}`}>
      {isPending?<><button className="order-details-button" onClick={onDetails}>DETAILS</button><button className="order-reject-button" onClick={onReject}>REJECT</button><button className="order-accept-button" onClick={onAccept}>ACCEPT</button></>:isReady?<><button className="order-details-button" onClick={onDetails}>DETAILS</button><button className="order-scan-button" onClick={onRelease}><Icon name="pickup" size={14}/> SCAN QR / RELEASE</button></>:isCompleted?<button className="order-record-button" onClick={onDetails}>VIEW RECORD</button>:<><button className="order-details-button" onClick={onDetails}>DETAILS</button><button className="order-advance-button" onClick={requiresCounterStep?onDetails:advance}>{requiresCounterStep?<><Icon name={order.stage==='Weighed'?'cash':'weight'} size={13}/>{order.stage==='Weighed'?' CONFIRM PAYMENT':' WEIGH LAUNDRY'}</>:`UPDATE: ${nextStage.toUpperCase()}`}</button></>}
    </div>
  </article>;
}

function RejectOrder({ order, onCancel, onConfirm }) {
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const reasonText = reason==='Other'?notes:reason;
  return <div className="release-backdrop" onMouseDown={event=>event.target===event.currentTarget&&onCancel()}><form className="release-dialog" onSubmit={event=>{event.preventDefault();if(reasonText.trim())onConfirm(reasonText.trim());}}><button type="button" className="release-close" onClick={onCancel} aria-label="Close"><Icon name="close" size={15}/></button><span className="eyebrow">BOOKING REVIEW</span><h2>Reject booking</h2><p>Choose or enter a reason for {order.id}. The reason will be saved with the booking.</p><select className="reject-reason-select" value={reason} onChange={event=>setReason(event.target.value)} required><option value="">Select a reason</option><option>Pickup slot unavailable</option><option>Service not available</option><option>Drop-off slot unavailable</option><option>Outside service area</option><option value="Other">Other</option></select>{reason==='Other'&&<textarea className="reject-reason-note" value={notes} onChange={event=>setNotes(event.target.value)} placeholder="Add a short reason" rows="3" required/>}<button className="button button-primary release-confirm" type="submit">CONFIRM REJECTION</button><button type="button" className="release-cancel" onClick={onCancel}>Cancel</button></form></div>;
}
