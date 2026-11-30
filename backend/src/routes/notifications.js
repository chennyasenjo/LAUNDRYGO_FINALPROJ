import { Router } from 'express';
import { getPool, sql } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use('/notifications', requireAuth);

router.get('/notifications/mine', async (req, res, next) => {
  try {
    const pool = await getPool();
    const [items, count] = await Promise.all([
      pool.request().input('user', sql.BigInt, req.user.UserId).query(`SELECT TOP 100 n.NotificationId AS id,n.Title AS title,n.Message AS message,
        o.OrderCode AS orderCode,n.CreatedAt AS createdAt,n.ReadAt AS readAt FROM dbo.Notifications n LEFT JOIN dbo.Orders o ON o.OrderId=n.OrderId
        WHERE n.UserId=@user ORDER BY n.CreatedAt DESC,n.NotificationId DESC`),
      pool.request().input('user', sql.BigInt, req.user.UserId).query('SELECT COUNT(*) AS unreadCount FROM dbo.Notifications WHERE UserId=@user AND ReadAt IS NULL'),
    ]);
    res.json({ notifications: items.recordset, unreadCount: count.recordset[0].unreadCount });
  } catch (error) { next(error); }
});

router.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: 'Notification not found.' });
    const pool = await getPool();
    const now = new Date();
    const result = await pool.request().input('id', sql.BigInt, id).input('user', sql.BigInt, req.user.UserId)
      .input('now', sql.DateTimeOffset, now).query('UPDATE dbo.Notifications SET ReadAt=COALESCE(ReadAt,@now) OUTPUT INSERTED.NotificationId AS id,INSERTED.ReadAt AS readAt WHERE NotificationId=@id AND UserId=@user');
    if (!result.recordset[0]) return res.status(404).json({ error: 'Notification not found.' });
    if (result.rowsAffected[0]) await pool.request().input('actor', sql.BigInt, req.user.UserId).input('id', sql.NVarChar(100), String(id))
      .input('details', sql.NVarChar(sql.MAX), JSON.stringify({ readAt: result.recordset[0].readAt })).input('now', sql.DateTimeOffset, now)
      .query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,AfterJson,CreatedAt) VALUES(@actor,'notification.read','Notification',@id,@details,@now)");
    res.json(result.recordset[0]);
  } catch (error) { next(error); }
});

router.post('/notifications/read-all', async (req, res, next) => {
  try {
    const pool = await getPool();
    const now = new Date();
    const result = await pool.request().input('user',sql.BigInt,req.user.UserId).input('now',sql.DateTimeOffset,now)
      .query('UPDATE dbo.Notifications SET ReadAt=@now WHERE UserId=@user AND ReadAt IS NULL');
    const count = result.rowsAffected[0] || 0;
    if (count) await pool.request().input('actor',sql.BigInt,req.user.UserId).input('details',sql.NVarChar(sql.MAX),JSON.stringify({count,readAt:now}))
      .input('now',sql.DateTimeOffset,now).query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,AfterJson,CreatedAt) VALUES(@actor,'notification.read_all','Notification',@details,@now)");
    res.json({ updatedCount: count, readAt: now });
  } catch (error) { next(error); }
});

export default router;
