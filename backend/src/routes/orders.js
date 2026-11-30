import { Router } from 'express';
import crypto from 'node:crypto';
import { getPool, sql } from '../db.js';
import { allowRoles, requireAuth } from '../auth.js';

const router = Router();
const statuses = ['pending_approval', 'received', 'weighed', 'paid', 'washing', 'drying', 'folding', 'ready_for_pickup', 'released', 'rejected'];
const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const tokenHash = (token) => crypto.createHash('sha256').update(token).digest('hex').toUpperCase();

function protectToken(token) {
  const key = process.env.QR_ENCRYPTION_KEY;
  if (!key || Buffer.byteLength(key) < 32) throw new Error('QR_ENCRYPTION_KEY must contain at least 32 characters.');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', crypto.createHash('sha256').update(key).digest(), iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.');
}

function unprotectToken(value) {
  const [ivPart, tagPart, dataPart] = String(value || '').split('.');
  const key = process.env.QR_ENCRYPTION_KEY;
  if (!key || !ivPart || !tagPart || !dataPart) throw new Error('Pickup QR is not available.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', crypto.createHash('sha256').update(key).digest(), Buffer.from(ivPart, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagPart, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(dataPart, 'base64url')), decipher.final()]).toString('utf8');
}

async function getStatuses(pool) {
  const result = await pool.request().query('SELECT OrderStatusId,Code,Name FROM dbo.OrderStatuses');
  return Object.fromEntries(result.recordset.map((row) => [row.Code, row]));
}

router.post('/orders', requireAuth, allowRoles('customer'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const errors = {};
    if (!body.serviceCode || String(body.serviceCode).length > 64) errors.serviceCode = ['Choose a laundry service.'];
    const weight = Number(body.estimatedWeightKg);
    if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) errors.estimatedWeightKg = ['Enter an estimated weight greater than 0 and no more than 1000 kg.'];
    const method = ['Cash', 'GCash', 'Maya'].find((x) => x.toLowerCase() === String(body.preferredPaymentMethod || '').toLowerCase());
    if (!method) errors.preferredPaymentMethod = ['Choose Cash, GCash, or Maya.'];
    if (body.notes != null && String(body.notes).length > 2000) errors.notes = ['Notes must be 2000 characters or fewer.'];
    if (body.bagsCount != null && (!Number.isInteger(Number(body.bagsCount)) || Number(body.bagsCount) < 0)) errors.bagsCount = ['Bag count must be zero or greater.'];
    if (Object.keys(errors).length) return res.status(400).json({ errors, title: 'One or more validation errors occurred.' });

    const pool = await getPool();
    const serviceResult = await pool.request().input('code', sql.NVarChar(64), String(body.serviceCode))
      .query('SELECT TOP 1 * FROM dbo.Services WHERE Code=@code AND IsActive=1');
    const service = serviceResult.recordset[0];
    if (!service) return res.status(400).json({ errors: { serviceCode: ['The selected service is unavailable. Refresh and choose another service.'] } });

    const codes = [...new Set((Array.isArray(body.addOnCodes) ? body.addOnCodes : []).map(String))];
    if (codes.length > 20) return res.status(400).json({ error: 'Choose no more than 20 add-ons.' });
    let addOns = [];
    if (codes.length) {
      const request = pool.request();
      const parameters = codes.map((code, index) => { request.input(`code${index}`, sql.NVarChar(64), code); return `@code${index}`; });
      const result = await request.query(`SELECT AddOnId,Code,Name,PricePerLoad FROM dbo.AddOns WHERE IsActive=1 AND Code IN (${parameters.join(',')})`);
      addOns = result.recordset;
      if (addOns.length !== codes.length) return res.status(400).json({ errors: { addOnCodes: ['One or more selected add-ons are unavailable. Refresh and try again.'] } });
    }

    const statusMap = await getStatuses(pool);
    const pending = statusMap.pending_approval;
    if (!pending) return res.status(500).json({ error: 'Pending order status is not configured.' });
    const now = new Date();
    const orderCode = `LG-${now.toISOString().slice(0, 10).replaceAll('-', '')}-${crypto.randomBytes(6).toString('hex').toUpperCase()}`.slice(0, 28);
    const requestedAt = body.requestedAt ? new Date(body.requestedAt) : null;
    if (requestedAt && Number.isNaN(requestedAt.getTime())) return res.status(400).json({ errors: { requestedAt: ['Choose a valid drop-off date and time.'] } });
    const readyAt = requestedAt ? new Date(requestedAt.getTime() + Number(service.TurnaroundHours) * 3600_000) : null;
    const estimate = roundMoney(Number(service.PricePerKg) * weight + addOns.reduce((sum, item) => sum + Number(item.PricePerLoad), 0));
    const transaction = new sql.Transaction(pool);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try {
      const inserted = await new sql.Request(transaction)
        .input('code', sql.NVarChar(32), orderCode).input('customer', sql.BigInt, req.user.UserId)
        .input('createdBy', sql.BigInt, req.user.UserId).input('status', sql.Int, pending.OrderStatusId)
        .input('service', sql.Int, service.ServiceId).input('customerName', sql.NVarChar(120), req.user.FullName)
        .input('customerPhone', sql.NVarChar(32), req.user.Phone || '').input('serviceName', sql.NVarChar(100), service.Name)
        .input('price', sql.Decimal(10, 2), service.PricePerKg).input('weight', sql.Decimal(8, 3), weight)
        .input('method', sql.NVarChar(16), method).input('source', sql.NVarChar(16), 'online')
        .input('requested', sql.DateTimeOffset, requestedAt).input('ready', sql.DateTimeOffset, readyAt)
        .input('bags', sql.Int, body.bagsCount == null ? null : Number(body.bagsCount))
        .input('notes', sql.NVarChar(2000), body.notes ? String(body.notes).trim() : null)
        .input('now', sql.DateTimeOffset, now)
        .query(`INSERT dbo.Orders(OrderCode,CustomerUserId,CreatedByUserId,OrderStatusId,ServiceId,CustomerNameSnapshot,CustomerPhoneSnapshot,
          ServiceNameSnapshot,PricePerKgSnapshot,EstimatedWeightKg,ActualWeightKg,BagsCount,PreferredPaymentMethod,Source,RequestedAt,
          EstimatedReadyAt,ReleasedAt,Notes,CreatedAt,UpdatedAt)
          OUTPUT INSERTED.OrderId VALUES(@code,@customer,@createdBy,@status,@service,@customerName,@customerPhone,@serviceName,@price,
          @weight,NULL,@bags,@method,@source,@requested,@ready,NULL,@notes,@now,@now)`);
      const orderId = inserted.recordset[0].OrderId;
      for (const item of addOns) {
        await new sql.Request(transaction).input('order', sql.BigInt, orderId).input('addOn', sql.Int, item.AddOnId)
          .input('name', sql.NVarChar(100), item.Name).input('price', sql.Decimal(10, 2), item.PricePerLoad)
          .query('INSERT dbo.OrderAddOns(OrderId,AddOnId,NameSnapshot,PriceSnapshot) VALUES(@order,@addOn,@name,@price)');
      }
      await new sql.Request(transaction).input('order', sql.BigInt, orderId).input('status', sql.Int, pending.OrderStatusId)
        .input('actor', sql.BigInt, req.user.UserId).input('now', sql.DateTimeOffset, now)
        .query('INSERT dbo.OrderStatusHistory(OrderId,FromStatusId,ToStatusId,ChangedByUserId,Reason,ChangedAt) VALUES(@order,NULL,@status,@actor,\'Booking submitted.\',@now)');
      await new sql.Request(transaction).input('actor', sql.BigInt, req.user.UserId).input('code', sql.NVarChar(100), orderCode)
        .input('details', sql.NVarChar(sql.MAX), JSON.stringify({ orderCode, serviceCode: service.Code, estimate }))
        .input('now', sql.DateTimeOffset, now)
        .query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,AfterJson,CreatedAt) VALUES(@actor,'order.created','Order',@code,@details,@now)");
      await new sql.Request(transaction).input('role', sql.NVarChar(24), 'staff').input('title', sql.NVarChar(160), 'New Booking Received')
        .input('message', sql.NVarChar(2000), `A new booking (${orderCode}) is waiting for approval.`)
        .input('order', sql.BigInt, orderId).input('actor', sql.BigInt, req.user.UserId).input('now', sql.DateTimeOffset, now)
        .query(`INSERT dbo.Notifications(UserId,OrderId,TriggeredByUserId,Title,Message,CreatedAt)
          SELECT u.UserId,@order,@actor,@title,@message,@now FROM dbo.Users u JOIN dbo.Roles r ON r.RoleId=u.RoleId WHERE r.Code=@role AND u.IsActive=1`);
      await transaction.commit();
      return res.status(201).json({ id: orderCode, service: service.Name, status: pending.Name,
        estimatedWeightKg: weight, estimatedTotal: estimate, requestedAt, bagsCount: body.bagsCount ?? null,
        preferredPaymentMethod: method, notes: body.notes || null, addOns: addOns.map((item) => item.Name),
        pickupQrValue: null, statusHistory: [{ status: pending.Name, changedAt: now, reason: 'Booking submitted.' }], createdAt: now });
    } catch (error) { await transaction.rollback(); throw error; }
  } catch (error) { next(error); }
});

router.get('/orders/mine', requireAuth, allowRoles('customer'), async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().input('customer', sql.BigInt, req.user.UserId).query(`
      SELECT o.OrderId,o.OrderCode,o.CustomerUserId,o.ServiceNameSnapshot,o.PricePerKgSnapshot,o.EstimatedWeightKg,o.ActualWeightKg,
        o.PreferredPaymentMethod,o.RequestedAt,o.BagsCount,o.Notes,o.CreatedAt,s.Name AS Status
      FROM dbo.Orders o JOIN dbo.OrderStatuses s ON s.OrderStatusId=o.OrderStatusId
      WHERE o.CustomerUserId=@customer ORDER BY o.CreatedAt DESC`);
    const rows = [];
    for (const order of result.recordset) {
      const [history, addOns, payment, qr] = await Promise.all([
        pool.request().input('id', sql.BigInt, order.OrderId).query(`SELECT s.Name AS Status,h.ChangedAt,h.Reason FROM dbo.OrderStatusHistory h JOIN dbo.OrderStatuses s ON s.OrderStatusId=h.ToStatusId WHERE h.OrderId=@id ORDER BY h.ChangedAt`),
        pool.request().input('id', sql.BigInt, order.OrderId).query('SELECT NameSnapshot FROM dbo.OrderAddOns WHERE OrderId=@id ORDER BY NameSnapshot'),
        pool.request().input('id', sql.BigInt, order.OrderId).query("SELECT TOP 1 Amount,Status FROM dbo.Payments WHERE OrderId=@id AND Status='confirmed'"),
        pool.request().input('id', sql.BigInt, order.OrderId).query('SELECT TOP 1 ProtectedToken,ExpiresAt FROM dbo.PickupTokens WHERE OrderId=@id AND UsedAt IS NULL AND RevokedAt IS NULL AND ExpiresAt>SYSDATETIMEOFFSET()'),
      ]);
      const fees = await pool.request().input('id', sql.BigInt, order.OrderId).query('SELECT SUM(PriceSnapshot) AS Total FROM dbo.OrderAddOns WHERE OrderId=@id');
      let pickupQrValue = null;
      if (qr.recordset[0] && order.Status === 'Ready for Pickup' && payment.recordset.length) {
        try { pickupQrValue = unprotectToken(qr.recordset[0].ProtectedToken); } catch { pickupQrValue = null; }
      }
      rows.push({ id: order.OrderCode, service: order.ServiceNameSnapshot, status: order.Status,
        estimatedWeightKg: Number(order.EstimatedWeightKg), estimatedTotal: roundMoney(Number(order.PricePerKgSnapshot) * Number(order.EstimatedWeightKg) + Number(fees.recordset[0]?.Total || 0)),
        requestedAt: order.RequestedAt, bagsCount: order.BagsCount, preferredPaymentMethod: order.PreferredPaymentMethod,
        notes: order.Notes, addOns: addOns.recordset.map((item) => item.NameSnapshot), pickupQrValue,
        statusHistory: history.recordset.map((item) => ({ status: item.Status, changedAt: item.ChangedAt, reason: item.Reason })), createdAt: order.CreatedAt });
    }
    return res.json(rows);
  } catch (error) { next(error); }
});

router.post('/orders/:orderCode/pickup-qr', requireAuth, allowRoles('customer'), async (req, res, next) => {
  try {
    const pool = await getPool();
    const orderResult = await pool.request().input('code', sql.NVarChar(32), req.params.orderCode)
      .input('customer', sql.BigInt, req.user.UserId).query(`SELECT o.OrderId,o.OrderCode,s.Code AS StatusCode FROM dbo.Orders o
        JOIN dbo.OrderStatuses s ON s.OrderStatusId=o.OrderStatusId WHERE o.OrderCode=@code AND o.CustomerUserId=@customer`);
    const order = orderResult.recordset[0];
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.StatusCode !== 'ready_for_pickup') return res.status(409).json({ error: 'Pickup QR is available only when the order is ready.' });
    const paid = await pool.request().input('id', sql.BigInt, order.OrderId).query("SELECT TOP 1 1 AS Paid FROM dbo.Payments WHERE OrderId=@id AND Status='confirmed'");
    if (!paid.recordset.length) return res.status(409).json({ error: 'Payment must be confirmed before pickup.' });
    const active = await pool.request().input('id', sql.BigInt, order.OrderId).query(`SELECT TOP 1 ProtectedToken,ExpiresAt FROM dbo.PickupTokens
      WHERE OrderId=@id AND UsedAt IS NULL AND RevokedAt IS NULL AND ExpiresAt>SYSDATETIMEOFFSET()`);
    if (active.recordset[0]) return res.json({ orderCode: order.OrderCode, token: unprotectToken(active.recordset[0].ProtectedToken), expiresAt: active.recordset[0].ExpiresAt });
    const token = crypto.randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60_000);
    const transaction = new sql.Transaction(pool);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try {
      await new sql.Request(transaction).input('id', sql.BigInt, order.OrderId).input('now', sql.DateTimeOffset, new Date())
        .query('UPDATE dbo.PickupTokens SET RevokedAt=@now WHERE OrderId=@id AND UsedAt IS NULL AND RevokedAt IS NULL');
      await new sql.Request(transaction).input('id', sql.BigInt, order.OrderId).input('actor', sql.BigInt, req.user.UserId)
        .input('hash', sql.NVarChar(128), tokenHash(token)).input('protected', sql.NVarChar(512), protectToken(token))
        .input('expires', sql.DateTimeOffset, expiresAt).input('now', sql.DateTimeOffset, new Date())
        .query('INSERT dbo.PickupTokens(OrderId,IssuedByUserId,TokenHash,ProtectedToken,ExpiresAt,UsedAt,RevokedAt,CreatedAt) VALUES(@id,@actor,@hash,@protected,@expires,NULL,NULL,@now)');
      await transaction.commit();
      return res.json({ orderCode: order.OrderCode, token, expiresAt });
    } catch (error) { await transaction.rollback(); throw error; }
  } catch (error) { next(error); }
});

export default router;
