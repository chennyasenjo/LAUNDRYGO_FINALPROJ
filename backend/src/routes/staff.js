import { Router } from 'express';
import crypto from 'node:crypto';
import { getPool, sql } from '../db.js';
import { allowRoles, requireAuth } from '../auth.js';

const router = Router();
router.use('/staff', requireAuth, allowRoles('staff', 'owner'));
const roundMoney = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const hashToken = (value) => crypto.createHash('sha256').update(value).digest('hex').toUpperCase();

function protectToken(token) {
  const key = process.env.QR_ENCRYPTION_KEY;
  if (!key || Buffer.byteLength(key) < 32) throw new Error('QR_ENCRYPTION_KEY must contain at least 32 characters.');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', crypto.createHash('sha256').update(key).digest(), iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.');
}

async function withOrder(pool, code, transaction = null) {
  const request = transaction ? new sql.Request(transaction) : pool.request();
  return request.input('code', sql.NVarChar(32), code).query(`SELECT o.*,s.Code AS StatusCode,s.Name AS StatusName,svc.Code AS ServiceCode,
    svc.Name AS CatalogServiceName FROM dbo.Orders o JOIN dbo.OrderStatuses s ON s.OrderStatusId=o.OrderStatusId
    JOIN dbo.Services svc ON svc.ServiceId=o.ServiceId WHERE o.OrderCode=@code`);
}

async function statusByCode(pool, code, transaction = null) {
  const request = transaction ? new sql.Request(transaction) : pool.request();
  return (await request.input('code', sql.NVarChar(32), code).query('SELECT OrderStatusId,Code,Name FROM dbo.OrderStatuses WHERE Code=@code')).recordset[0];
}

async function addHistory(transaction, orderId, fromId, toId, actorId, reason, now) {
  await new sql.Request(transaction).input('order', sql.BigInt, orderId).input('from', sql.Int, fromId)
    .input('to', sql.Int, toId).input('actor', sql.BigInt, actorId).input('reason', sql.NVarChar(1000), reason)
    .input('now', sql.DateTimeOffset, now)
    .query('INSERT dbo.OrderStatusHistory(OrderId,FromStatusId,ToStatusId,ChangedByUserId,Reason,ChangedAt) VALUES(@order,@from,@to,@actor,@reason,@now)');
}

async function writeAudit(transaction, actor, code, action, data, now) {
  await new sql.Request(transaction).input('actor', sql.BigInt, actor).input('code', sql.NVarChar(100), code)
    .input('action', sql.NVarChar(80), action).input('data', sql.NVarChar(sql.MAX), JSON.stringify(data))
    .input('now', sql.DateTimeOffset, now)
    .query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,AfterJson,CreatedAt) VALUES(@actor,@action,'Order',@code,@data,@now)");
}

async function notifyCustomer(transaction, order, actor, title, message, now) {
  if (!order.CustomerUserId) return;
  await new sql.Request(transaction).input('user', sql.BigInt, order.CustomerUserId).input('order', sql.BigInt, order.OrderId)
    .input('actor', sql.BigInt, actor).input('title', sql.NVarChar(160), title).input('message', sql.NVarChar(2000), message)
    .input('now', sql.DateTimeOffset, now)
    .query('INSERT dbo.Notifications(UserId,OrderId,TriggeredByUserId,Title,Message,CreatedAt) VALUES(@user,@order,@actor,@title,@message,@now)');
}

async function getDetail(pool, order) {
  const [history, payments, addOns] = await Promise.all([
    pool.request().input('id', sql.BigInt, order.OrderId).query(`SELECT f.Name AS FromStatus,t.Name AS ToStatus,u.FullName AS ChangedBy,h.Reason,h.ChangedAt
      FROM dbo.OrderStatusHistory h LEFT JOIN dbo.OrderStatuses f ON f.OrderStatusId=h.FromStatusId
      JOIN dbo.OrderStatuses t ON t.OrderStatusId=h.ToStatusId LEFT JOIN dbo.Users u ON u.UserId=h.ChangedByUserId WHERE h.OrderId=@id ORDER BY h.ChangedAt`),
    pool.request().input('id', sql.BigInt, order.OrderId).query('SELECT Amount,Method,Status,Reference,ConfirmedAt FROM dbo.Payments WHERE OrderId=@id ORDER BY CreatedAt'),
    pool.request().input('id', sql.BigInt, order.OrderId).query('SELECT NameSnapshot,PriceSnapshot FROM dbo.OrderAddOns WHERE OrderId=@id ORDER BY NameSnapshot'),
  ]);
  const addOnTotal = addOns.recordset.reduce((sum, row) => sum + Number(row.PriceSnapshot), 0);
  const finalTotal = order.ActualWeightKg == null ? null : roundMoney(Number(order.PricePerKgSnapshot) * Number(order.ActualWeightKg) + addOnTotal);
  const estimatedTotal = roundMoney(Number(order.PricePerKgSnapshot) * Number(order.EstimatedWeightKg) + addOnTotal);
  return { orderCode: order.OrderCode, customerUserId: order.CustomerUserId, customerName: order.CustomerNameSnapshot,
    customerPhone: order.CustomerPhoneSnapshot, source: order.Source, service: order.ServiceNameSnapshot,
    pricePerKg: Number(order.PricePerKgSnapshot), estimatedWeightKg: Number(order.EstimatedWeightKg),
    actualWeightKg: order.ActualWeightKg == null ? null : Number(order.ActualWeightKg), estimatedTotal, finalTotal,
    bagsCount: order.BagsCount, preferredPaymentMethod: order.PreferredPaymentMethod, status: order.StatusName,
    requestedAt: order.RequestedAt, estimatedReadyAt: order.EstimatedReadyAt, releasedAt: order.ReleasedAt, notes: order.Notes,
    addOns: addOns.recordset.map((row) => row.NameSnapshot),
    statusHistory: history.recordset.map((row) => ({ fromStatus: row.FromStatus, toStatus: row.ToStatus, changedBy: row.ChangedBy, reason: row.Reason, changedAt: row.ChangedAt })),
    payments: payments.recordset.map((row) => ({ amount: Number(row.Amount), method: row.Method, status: row.Status, reference: row.Reference, confirmedAt: row.ConfirmedAt })),
    createdAt: order.CreatedAt };
}

router.get('/staff/orders', async (req, res, next) => {
  try {
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const pageSize = Math.max(1, Math.min(100, Number.parseInt(req.query.pageSize, 10) || 25));
    const status = String(req.query.status || '').trim();
    const search = String(req.query.search || '').trim().slice(0, 120);
    const pool = await getPool();
    const query = pool.request().input('offset', sql.Int, (page - 1) * pageSize).input('limit', sql.Int, pageSize)
      .input('status', sql.NVarChar(32), status ? status.toLowerCase().replace(/[ -]/g, '_') : null)
      .input('search', sql.NVarChar(130), search ? `%${search}%` : null);
    const result = await query.query(`SELECT o.OrderCode,o.CustomerNameSnapshot,o.CustomerPhoneSnapshot,o.ServiceNameSnapshot,
      o.EstimatedWeightKg,o.ActualWeightKg,o.PricePerKgSnapshot,o.RequestedAt,o.CreatedAt,s.Name AS Status,
      o.OrderId,(SELECT SUM(a.PriceSnapshot) FROM dbo.OrderAddOns a WHERE a.OrderId=o.OrderId) AS AddOnTotal FROM dbo.Orders o JOIN dbo.OrderStatuses s ON s.OrderStatusId=o.OrderStatusId
      WHERE (@status IS NULL OR s.Code=@status) AND (@search IS NULL OR o.OrderCode LIKE @search OR o.CustomerNameSnapshot LIKE @search OR o.CustomerPhoneSnapshot LIKE @search)
      ORDER BY o.CreatedAt DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
    const totalResult = await pool.request().input('status', sql.NVarChar(32), status ? status.toLowerCase().replace(/[ -]/g, '_') : null)
      .input('search', sql.NVarChar(130), search ? `%${search}%` : null).query(`SELECT COUNT_BIG(*) AS TotalCount FROM dbo.Orders o
      JOIN dbo.OrderStatuses s ON s.OrderStatusId=o.OrderStatusId WHERE (@status IS NULL OR s.Code=@status)
      AND (@search IS NULL OR o.OrderCode LIKE @search OR o.CustomerNameSnapshot LIKE @search OR o.CustomerPhoneSnapshot LIKE @search)`);
    const orders = result.recordset.map((row) => ({ orderCode: row.OrderCode, customerName: row.CustomerNameSnapshot,
      customerPhone: row.CustomerPhoneSnapshot, service: row.ServiceNameSnapshot, status: row.Status,
      estimatedWeightKg: Number(row.EstimatedWeightKg), actualWeightKg: row.ActualWeightKg == null ? null : Number(row.ActualWeightKg),
      estimatedTotal: Number(row.PricePerKgSnapshot) * Number(row.EstimatedWeightKg) + Number(row.AddOnTotal || 0), requestedAt: row.RequestedAt, createdAt: row.CreatedAt }));
    return res.json({ orders, page, pageSize, totalCount: Number(totalResult.recordset[0].TotalCount) });
  } catch (error) { next(error); }
});

router.get('/staff/orders/:orderCode', async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await withOrder(pool, req.params.orderCode);
    if (!result.recordset[0]) return res.status(404).json({ error: 'Order not found.' });
    return res.json(await getDetail(pool, result.recordset[0]));
  } catch (error) { next(error); }
});

router.post('/staff/orders/walk-in', async (req, res, next) => {
  try {
    const { customerName, serviceCode, estimatedWeightKg, preferredPaymentMethod } = req.body || {};
    const name = String(customerName || '').trim();
    const phone = String(req.body?.customerPhone || '').trim().replace(/[\s()\-]/g, '');
    const weight = Number(estimatedWeightKg);
    const method = ['Cash', 'GCash', 'Maya'].find((x) => x.toLowerCase() === String(preferredPaymentMethod || '').toLowerCase());
    const errors = {};
    if (!name || name.length > 120) errors.customerName = ['Enter a customer name up to 120 characters.'];
    if (phone && !/^\+?\d{7,16}$/.test(phone)) errors.customerPhone = ['Enter a valid phone number.'];
    if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) errors.estimatedWeightKg = ['Enter a weight greater than 0 and no more than 1000 kg.'];
    if (!method) errors.preferredPaymentMethod = ['Choose Cash, GCash, or Maya.'];
    if (Object.keys(errors).length) return res.status(400).json({ errors, title: 'One or more validation errors occurred.' });
    const pool = await getPool();
    const serviceResult = await pool.request().input('code', sql.NVarChar(64), serviceCode).query('SELECT TOP 1 * FROM dbo.Services WHERE Code=@code AND IsActive=1');
    const service = serviceResult.recordset[0];
    if (!service) return res.status(400).json({ errors: { serviceCode: ['Choose an active service.'] } });
    const statuses = await statusByCode(pool, 'pending_approval');
    const now = new Date();
    const code = `LG-${now.toISOString().slice(0,10).replaceAll('-','')}-${crypto.randomBytes(6).toString('hex').toUpperCase()}`.slice(0, 28);
    const transaction = new sql.Transaction(pool);
    await transaction.begin();
    try {
      const inserted = await new sql.Request(transaction).input('code', sql.NVarChar(32), code).input('creator', sql.BigInt, req.user.UserId)
        .input('status', sql.Int, statuses.OrderStatusId).input('service', sql.Int, service.ServiceId)
        .input('customer', sql.NVarChar(120), name).input('phone', sql.NVarChar(32), phone || '')
        .input('serviceName', sql.NVarChar(100), service.Name).input('price', sql.Decimal(10,2), service.PricePerKg)
        .input('weight', sql.Decimal(8,3), weight).input('method', sql.NVarChar(16), method)
        .input('notes', sql.NVarChar(2000), req.body?.notes || null).input('now', sql.DateTimeOffset, now)
        .query(`INSERT dbo.Orders(OrderCode,CustomerUserId,CreatedByUserId,OrderStatusId,ServiceId,CustomerNameSnapshot,CustomerPhoneSnapshot,
          ServiceNameSnapshot,PricePerKgSnapshot,EstimatedWeightKg,ActualWeightKg,BagsCount,PreferredPaymentMethod,Source,RequestedAt,EstimatedReadyAt,ReleasedAt,Notes,CreatedAt,UpdatedAt)
          OUTPUT INSERTED.OrderId VALUES(@code,NULL,@creator,@status,@service,@customer,@phone,@serviceName,@price,@weight,NULL,NULL,@method,'walk_in',NULL,NULL,NULL,@notes,@now,@now)`);
      const orderId = inserted.recordset[0].OrderId;
      await addHistory(transaction, orderId, null, statuses.OrderStatusId, req.user.UserId, 'Walk-in booking recorded.', now);
      await writeAudit(transaction, req.user.UserId, code, 'order.walk_in_created', { orderCode: code, customerName: name, serviceCode }, now);
      await transaction.commit();
      return res.status(201).json({ orderCode: code, status: statuses.Name, message: 'Walk-in order recorded.' });
    } catch (error) { await transaction.rollback(); throw error; }
  } catch (error) { next(error); }
});

async function mutateStatus(req, res, next, config) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  try {
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    const result = await transaction.request().input('code', sql.NVarChar(32), req.params.orderCode)
      .query(`SELECT o.*,s.Code AS StatusCode,s.Name AS StatusName FROM dbo.Orders o WITH (UPDLOCK,HOLDLOCK)
        JOIN dbo.OrderStatuses s ON s.OrderStatusId=o.OrderStatusId WHERE o.OrderCode=@code`);
    const order = result.recordset[0];
    if (!order) { await transaction.rollback(); return res.status(404).json({ error: 'Order not found.' }); }
    const validation = await config.validate?.(pool, transaction, order, req);
    if (validation) { await transaction.rollback(); return res.status(validation.status || 409).json({ error: validation.error }); }
    const target = await statusByCode(pool, config.to, transaction);
    if (!target) { await transaction.rollback(); return res.status(500).json({ error: 'Order status is not configured.' }); }
    const now = new Date();
    await transaction.request().input('id', sql.BigInt, order.OrderId).input('status', sql.Int, target.OrderStatusId)
      .input('now', sql.DateTimeOffset, now).query('UPDATE dbo.Orders SET OrderStatusId=@status,UpdatedAt=@now WHERE OrderId=@id');
    await addHistory(transaction, order.OrderId, order.OrderStatusId, target.OrderStatusId, req.user.UserId, config.reason(req, order), now);
    await writeAudit(transaction, req.user.UserId, order.OrderCode, config.action, config.audit?.(req, order) || { status: target.Code }, now);
    await notifyCustomer(transaction, order, req.user.UserId, config.title, config.message(order, target), now);
    if (config.extra) await config.extra(pool, transaction, order, req, target, now);
    await transaction.commit();
    return res.json({ orderCode: order.OrderCode, status: target.Name, finalTotal: config.finalTotal?.(order) ?? null,
      pickupQrIssued: Boolean(config.pickupQrIssued), message: config.success });
  } catch (error) {
    try { await transaction.rollback(); } catch { /* transaction may have failed before begin */ }
    next(error);
  }
}

router.post('/staff/orders/:orderCode/accept', (req, res, next) => mutateStatus(req, res, next, {
  to: 'received', action: 'order.accepted', success: 'Booking accepted.', title: 'Booking Accepted',
  reason: () => 'Booking accepted by staff.', message: (o) => `Booking ${o.OrderCode} was accepted.`,
  validate: async (_pool, _tx, o) => o.StatusCode !== 'pending_approval' ? { error: 'Only pending bookings can be accepted.' } : null,
}));

router.post('/staff/orders/:orderCode/reject', (req, res, next) => {
  const reason = String(req.body?.reason || '').trim();
  if (reason.length < 8 || reason.length > 500) return res.status(400).json({ errors: { reason: ['Provide a rejection reason between 8 and 500 characters.'] } });
  return mutateStatus(req, res, next, {
    to: 'rejected', action: 'order.rejected', success: 'Booking rejected.', title: 'Booking Rejected',
    reason: () => reason, audit: () => ({ reason }), message: (o) => `Booking ${o.OrderCode} was rejected: ${reason}`,
    validate: async (_pool, _tx, o) => o.StatusCode !== 'pending_approval' ? { error: 'Only pending bookings can be rejected.' } : null,
  });
});

router.post('/staff/orders/:orderCode/weight', async (req, res, next) => {
  const weight = Number(req.body?.weightKg);
  if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) return res.status(400).json({ errors: { weightKg: ['Enter a final weight greater than 0 and no more than 1000 kg.'] } });
  const pool = await getPool();
  const probe = await withOrder(pool, req.params.orderCode);
  const order = probe.recordset[0];
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.StatusCode !== 'received') return res.status(409).json({ error: 'Record final weight after accepting the booking and before payment.' });
  const addon = await pool.request().input('id', sql.BigInt, order.OrderId).query('SELECT SUM(PriceSnapshot) AS Total FROM dbo.OrderAddOns WHERE OrderId=@id');
  const finalTotal = roundMoney(Number(order.PricePerKgSnapshot) * weight + Number(addon.recordset[0].Total || 0));
  return mutateStatus(req, res, next, {
    to: 'weighed', action: 'order.weight_recorded', success: 'Final weight recorded.', title: 'Laundry Weighed',
    reason: () => `Final weight recorded: ${weight} kg.`, audit: () => ({ weightKg: weight, finalTotal }), finalTotal: () => finalTotal,
    message: (o) => `Order ${o.OrderCode} was weighed. Final total: ₱${finalTotal.toFixed(2)}.`,
    validate: async (_p,_t,o) => o.StatusCode !== 'received' ? { error: 'Record final weight after accepting the booking and before payment.' } : null,
    extra: async (_p, tx, o) => { await tx.request().input('id', sql.BigInt, o.OrderId).input('weight', sql.Decimal(8,3), weight)
      .query('UPDATE dbo.Orders SET ActualWeightKg=@weight WHERE OrderId=@id'); },
  });
});

router.post('/staff/orders/:orderCode/confirm-payment', async (req, res, next) => {
  const method = ['Cash','GCash','Maya'].find((x) => x.toLowerCase() === String(req.body?.method || '').toLowerCase());
  const reference = String(req.body?.reference || '').trim() || null;
  if (!method) return res.status(400).json({ errors: { method: ['Choose Cash, GCash, or Maya.'] } });
  if (method !== 'Cash' && !reference) return res.status(400).json({ errors: { reference: ['Enter the GCash or Maya payment reference.'] } });
  if (reference?.length > 120) return res.status(400).json({ errors: { reference: ['Payment reference must be 120 characters or fewer.'] } });
  const pool = await getPool();
  const probe = await withOrder(pool, req.params.orderCode);
  const order = probe.recordset[0];
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.StatusCode !== 'weighed' || order.ActualWeightKg == null) return res.status(409).json({ error: 'Record the final weight before confirming payment.' });
  const addon = await pool.request().input('id', sql.BigInt, order.OrderId).query('SELECT SUM(PriceSnapshot) AS Total FROM dbo.OrderAddOns WHERE OrderId=@id');
  const total = roundMoney(Number(order.PricePerKgSnapshot) * Number(order.ActualWeightKg) + Number(addon.recordset[0].Total || 0));
  return mutateStatus(req, res, next, {
    to: 'paid', action: 'payment.confirmed', success: 'Payment confirmed.', title: 'Payment Confirmed',
    reason: () => `Payment confirmed: ₱${total.toFixed(2)} via ${method}.`, audit: () => ({ finalTotal: total, method, reference }),
    finalTotal: () => total, message: (o) => `Payment for order ${o.OrderCode} was confirmed.`,
    validate: async (_p,tx,o) => {
      if (o.StatusCode !== 'weighed' || o.ActualWeightKg == null) return { error: 'Record the final weight before confirming payment.' };
      const already = await tx.request().input('id',sql.BigInt,o.OrderId).query("SELECT TOP 1 1 AS Paid FROM dbo.Payments WHERE OrderId=@id AND Status='confirmed'");
      return already.recordset.length ? { error: 'Payment for this order is already confirmed.' } : null;
    },
    extra: async (_p,tx,o,_req,_target,now) => tx.request().input('order',sql.BigInt,o.OrderId).input('actor',sql.BigInt,req.user.UserId)
      .input('amount',sql.Decimal(12,2),total).input('method',sql.NVarChar(16),method).input('reference',sql.NVarChar(120),reference)
      .input('now',sql.DateTimeOffset,now).query("INSERT dbo.Payments(OrderId,ConfirmedByUserId,Amount,Method,Status,Reference,ConfirmedAt,CreatedAt) VALUES(@order,@actor,@amount,@method,'confirmed',@reference,@now,@now)"),
  });
});

router.post('/staff/orders/:orderCode/advance', async (req, res, next) => {
  const pool = await getPool();
  const probe = await withOrder(pool, req.params.orderCode);
  const order = probe.recordset[0];
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const index = ['paid','washing','drying','folding'].indexOf(order.StatusCode);
  if (index < 0) return res.status(409).json({ error: 'This order cannot be advanced from its current status.' });
  const nextCode = ['washing','drying','folding','ready_for_pickup'][index];
  const expectedCode = order.StatusCode;
  const qrIssued = nextCode === 'ready_for_pickup';
  return mutateStatus(req, res, next, {
    to: nextCode, action: 'order.status_advanced', success: qrIssued ? 'Order is ready; a one-time pickup QR was issued.' : 'Order status advanced.',
    pickupQrIssued: qrIssued,
    title: qrIssued ? 'Order Ready for Pickup' : 'Order Updated', reason: (_req,_order) => `Status advanced to ${nextCode.replaceAll('_',' ')}.`,
    audit: () => ({ status: nextCode, pickupQrIssued: qrIssued }),
    message: (o,t) => qrIssued ? `Order ${o.OrderCode} is ready. Your one-time pickup QR is available in your orders.` : `Order ${o.OrderCode} moved to ${t.Name}.`,
    validate: async (_p,_t,o) => o.StatusCode !== expectedCode ? { error:'The order changed while you were processing it. Refresh and try again.' }
      : !['paid','washing','drying','folding'].includes(o.StatusCode) ? { error:'This order cannot be advanced from its current status.' } : null,
    extra: async (_p,tx,o,_r,_t,now) => {
      if (!qrIssued) return;
      const token = crypto.randomBytes(32).toString('base64url');
      await tx.request().input('id',sql.BigInt,o.OrderId).input('now',sql.DateTimeOffset,now)
        .query('UPDATE dbo.PickupTokens SET RevokedAt=@now WHERE OrderId=@id AND UsedAt IS NULL AND RevokedAt IS NULL');
      await tx.request().input('id',sql.BigInt,o.OrderId).input('actor',sql.BigInt,req.user.UserId)
        .input('hash',sql.NVarChar(128),hashToken(token)).input('encrypted',sql.NVarChar(512),protectToken(token))
        .input('expires',sql.DateTimeOffset,new Date(now.getTime()+7*24*60*60_000)).input('now',sql.DateTimeOffset,now)
        .query('INSERT dbo.PickupTokens(OrderId,IssuedByUserId,TokenHash,ProtectedToken,ExpiresAt,CreatedAt) VALUES(@id,@actor,@hash,@encrypted,@expires,@now)');
    },
  });
});

router.post('/staff/pickup/redeem', async (req, res, next) => {
  try {
    const token = String(req.body?.token || '').trim();
    if (!token || token.length > 256) return res.status(400).json({ errors: { token: ['Enter a valid pickup QR token.'] } });
    const pool = await getPool();
    const transaction = new sql.Transaction(pool);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try {
      const found = await transaction.request().input('hash',sql.NVarChar(128),hashToken(token)).query(`SELECT t.*,o.OrderCode,o.CustomerUserId,o.CustomerNameSnapshot,o.OrderStatusId,s.Code AS StatusCode
        FROM dbo.PickupTokens t JOIN dbo.Orders o ON o.OrderId=t.OrderId JOIN dbo.OrderStatuses s ON s.OrderStatusId=o.OrderStatusId
        WHERE t.TokenHash=@hash`);
      const item = found.recordset[0];
      if (!item) { await transaction.rollback(); return res.status(404).json({ error: 'Pickup QR is invalid.' }); }
      if (item.UsedAt) { await transaction.rollback(); return res.status(409).json({ error: 'This pickup QR has already been used.' }); }
      if (item.RevokedAt) { await transaction.rollback(); return res.status(409).json({ error: 'This pickup QR is no longer valid.' }); }
      if (new Date(item.ExpiresAt) <= new Date()) { await transaction.rollback(); return res.status(410).json({ error: 'This pickup QR has expired.' }); }
      if (item.StatusCode !== 'ready_for_pickup') { await transaction.rollback(); return res.status(409).json({ error: 'Order is not ready for pickup.' }); }
      const paid = await transaction.request().input('id',sql.BigInt,item.OrderId).query("SELECT TOP 1 1 AS Paid FROM dbo.Payments WHERE OrderId=@id AND Status='confirmed'");
      if (!paid.recordset.length) { await transaction.rollback(); return res.status(409).json({ error: 'Payment must be confirmed before release.' }); }
      const released = await statusByCode(pool,'released',transaction);
      const now = new Date();
      const consume = await transaction.request().input('id',sql.BigInt,item.PickupTokenId).input('now',sql.DateTimeOffset,now)
        .query('UPDATE dbo.PickupTokens SET UsedAt=@now WHERE PickupTokenId=@id AND UsedAt IS NULL AND RevokedAt IS NULL AND ExpiresAt>@now');
      if (consume.rowsAffected[0] !== 1) { await transaction.rollback(); return res.status(409).json({ error: 'This pickup QR has already been used or is no longer valid.' }); }
      await transaction.request().input('id',sql.BigInt,item.OrderId).input('status',sql.Int,released.OrderStatusId).input('now',sql.DateTimeOffset,now)
        .query('UPDATE dbo.Orders SET OrderStatusId=@status,ReleasedAt=@now,UpdatedAt=@now WHERE OrderId=@id');
      await addHistory(transaction,item.OrderId,item.OrderStatusId,released.OrderStatusId,req.user.UserId,'Pickup QR verified and redeemed.',now);
      await writeAudit(transaction,req.user.UserId,item.OrderCode,'pickup.qr_redeemed',{orderCode:item.OrderCode,pickupTokenId:item.PickupTokenId},now);
      await notifyCustomer(transaction,item,req.user.UserId,'Laundry Released',`Order ${item.OrderCode} was released after pickup verification.`,now);
      await transaction.commit();
      return res.json({ orderCode:item.OrderCode,status:released.Name,customerName:item.CustomerNameSnapshot,releasedAt:now });
    } catch (error) { await transaction.rollback(); throw error; }
  } catch (error) { next(error); }
});

export default router;
