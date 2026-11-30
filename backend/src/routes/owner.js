import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getPool, sql } from '../db.js';
import { allowRoles, logAudit, normalizeEmail, normalizePhone, requireAuth } from '../auth.js';

const router = Router();
router.use('/owner', requireAuth, allowRoles('owner'));
const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

function validAccount(body) {
  const errors = {};
  const name = String(body?.name || '').trim();
  const email = normalizeEmail(body?.email);
  const phone = normalizePhone(body?.phone);
  const password = body?.password;
  if (!name || name.length > 120) errors.name = ['Enter a name up to 120 characters.'];
  if (!email && !phone) errors.email = ['Enter an email address or phone number.'];
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) errors.email = ['Enter a valid email address.'];
  if (phone && (phone.length > 32 || !/^\+?\d{7,16}$/.test(phone))) errors.phone = ['Enter a valid phone number.'];
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    errors.password = ['Use at least 8 characters, no more than 72 UTF-8 bytes, and include an uppercase letter, lowercase letter, and number.'];
  }
  return { errors, name, email, phone };
}

router.get('/owner/accounts', async (_req, res, next) => {
  try {
    const result = await (await getPool()).request().query(`SELECT u.UserId AS id,u.FullName AS name,u.Email AS email,u.Phone AS phone,
      r.Code AS role,u.IsActive AS isActive,u.CreatedAt AS createdAt FROM dbo.Users u JOIN dbo.Roles r ON r.RoleId=u.RoleId
      WHERE r.Code IN ('staff','owner') ORDER BY r.Code,u.FullName`);
    res.json(result.recordset);
  } catch (error) { next(error); }
});

router.post('/owner/staff', async (req, res, next) => {
  try {
    const { errors, name, email, phone } = validAccount(req.body);
    if (Object.keys(errors).length) return res.status(400).json({ errors, title: 'One or more validation errors occurred.' });
    const pool = await getPool();
    const role = await pool.request().query("SELECT RoleId FROM dbo.Roles WHERE Code='staff'");
    if (!role.recordset[0]) return res.status(500).json({ error: 'Staff role is not configured.' });
    const hash = await bcrypt.hash(req.body.password, 12);
    const now = new Date();
    const transaction = new sql.Transaction(pool);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try {
      const exists = await new sql.Request(transaction).input('email',sql.NVarChar(254),email).input('phone',sql.NVarChar(32),phone)
        .query('SELECT TOP 1 1 AS Found FROM dbo.Users WHERE (@email IS NOT NULL AND Email=@email) OR (@phone IS NOT NULL AND Phone=@phone)');
      if (exists.recordset.length) { await transaction.rollback(); return res.status(409).json({ error: 'An account already uses that email or phone number.' }); }
      const created = await new sql.Request(transaction).input('role',sql.Int,role.recordset[0].RoleId)
        .input('email',sql.NVarChar(254),email).input('phone',sql.NVarChar(32),phone).input('hash',sql.NVarChar(512),hash)
        .input('name',sql.NVarChar(120),name).input('now',sql.DateTimeOffset,now)
        .query(`INSERT dbo.Users(RoleId,Email,Phone,PasswordHash,FullName,SecurityStamp,IsActive,CreatedAt,UpdatedAt)
          OUTPUT INSERTED.UserId,INSERTED.FullName,INSERTED.Email,INSERTED.Phone,INSERTED.IsActive,INSERTED.CreatedAt
          VALUES(@role,@email,@phone,@hash,@name,NEWID(),1,@now,@now)`);
      const user = created.recordset[0];
      await new sql.Request(transaction).input('actor',sql.BigInt,req.user.UserId).input('id',sql.NVarChar(100),String(user.UserId))
        .input('now',sql.DateTimeOffset,now).query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,CreatedAt) VALUES(@actor,'account.staff_created','User',@id,@now)");
      await transaction.commit();
      res.status(201).json({ id:Number(user.UserId),name:user.FullName,email:user.Email,phone:user.Phone,role:'staff',isActive:user.IsActive,createdAt:user.CreatedAt });
    } catch (error) {
      await transaction.rollback();
      if ([2601,2627].includes(error.number)) return res.status(409).json({ error: 'An account already uses that email or phone number.' });
      throw error;
    }
  } catch (error) { next(error); }
});

router.patch('/owner/accounts/:userId/role', async (req, res, next) => {
  try {
    const id = Number(req.params.userId);
    const roleCode = String(req.body?.role || '').toLowerCase();
    if (!Number.isSafeInteger(id) || !['staff','owner'].includes(roleCode)) return res.status(400).json({ error: 'Choose a valid staff or owner role.' });
    if (id === Number(req.user.UserId) && roleCode !== 'owner') return res.status(409).json({ error: 'You cannot remove your own owner access.' });
    const pool = await getPool();
    const result = await pool.request().input('id',sql.BigInt,id).input('role',sql.NVarChar(24),roleCode)
      .input('stamp',sql.UniqueIdentifier,crypto.randomUUID())
      .query('UPDATE u SET RoleId=r.RoleId,SecurityStamp=@stamp,UpdatedAt=SYSDATETIMEOFFSET() OUTPUT INSERTED.UserId FROM dbo.Users u CROSS JOIN dbo.Roles r WHERE u.UserId=@id AND r.Code=@role');
    if (!result.rowsAffected[0]) return res.status(404).json({ error: 'Account or role not found.' });
    await logAudit(req.user.UserId,'account.role_changed','User',id,{role:roleCode});
    res.json({ message:'Account role updated.' });
  } catch (error) { next(error); }
});

router.patch('/owner/accounts/:userId/active', async (req, res, next) => {
  try {
    const id=Number(req.params.userId), active=req.body?.isActive;
    if (!Number.isSafeInteger(id) || typeof active !== 'boolean') return res.status(400).json({ error:'Provide a valid account ID and active state.' });
    if (id===Number(req.user.UserId) && !active) return res.status(409).json({ error:'You cannot deactivate your own account.' });
    const pool=await getPool();
    const result=await pool.request().input('id',sql.BigInt,id).input('active',sql.Bit,active).input('stamp',sql.UniqueIdentifier,crypto.randomUUID())
      .query('UPDATE dbo.Users SET IsActive=@active,SecurityStamp=@stamp,UpdatedAt=SYSDATETIMEOFFSET() OUTPUT INSERTED.UserId WHERE UserId=@id');
    if (!result.rowsAffected[0]) return res.status(404).json({error:'Account not found.'});
    await logAudit(req.user.UserId,active?'account.activated':'account.deactivated','User',id,{isActive:active});
    res.json({message:'Account status updated.'});
  } catch(error){next(error);}
});

router.post('/owner/accounts/:userId/reset-password', async(req,res,next)=>{
  try{
    const id=Number(req.params.userId),password=req.body?.password;
    if(!Number.isSafeInteger(id) || typeof password!=='string' || password.length<8 || Buffer.byteLength(password,'utf8')>72 || !/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/\d/.test(password))
      return res.status(400).json({errors:{password:['Use at least 8 characters, no more than 72 UTF-8 bytes, and include an uppercase letter, lowercase letter, and number.']}});
    const pool=await getPool();
    const hash=await bcrypt.hash(password,12);
    const updated=await pool.request().input('id',sql.BigInt,id).input('hash',sql.NVarChar(512),hash).input('stamp',sql.UniqueIdentifier,crypto.randomUUID())
      .query("UPDATE u SET PasswordHash=@hash,SecurityStamp=@stamp,UpdatedAt=SYSDATETIMEOFFSET() OUTPUT INSERTED.UserId FROM dbo.Users u JOIN dbo.Roles r ON r.RoleId=u.RoleId WHERE u.UserId=@id AND r.Code IN ('staff','owner')");
    if(!updated.rowsAffected[0]) return res.status(404).json({error:'Managed account not found.'});
    await logAudit(req.user.UserId,'account.password_reset','User',id);
    res.json({message:'Password reset successfully.'});
  }catch(error){next(error);}
});

router.get('/owner/audit-logs', async(req,res,next)=>{
  try{
    const page=Math.max(1,Number.parseInt(req.query.page,10)||1),pageSize=Math.max(1,Math.min(100,Number.parseInt(req.query.pageSize,10)||50));
    const search=String(req.query.search||'').trim().slice(0,100), action=String(req.query.action||'').trim().slice(0,80);
    const from=req.query.from?new Date(`${req.query.from}T00:00:00Z`):null, to=req.query.to?new Date(`${req.query.to}T00:00:00Z`):null;
    const pool=await getPool();
    const bind=(request)=>request.input('search',sql.NVarChar(110),search?`%${search}%`:null).input('action',sql.NVarChar(80),action||null)
      .input('from',sql.DateTimeOffset,from).input('to',sql.DateTimeOffset,to?new Date(to.getTime()+86400000):null);
    const count=await bind(pool.request()).query(`SELECT COUNT_BIG(*) AS totalCount FROM dbo.AuditLogs a LEFT JOIN dbo.Users u ON u.UserId=a.ActorUserId
      WHERE (@action IS NULL OR a.ActionCode=@action) AND (@search IS NULL OR a.ActionCode LIKE @search OR a.EntityType LIKE @search OR a.EntityId LIKE @search OR u.FullName LIKE @search)
      AND (@from IS NULL OR a.CreatedAt>=@from) AND (@to IS NULL OR a.CreatedAt<@to)`);
    const items=await bind(pool.request()).input('offset',sql.Int,(page-1)*pageSize).input('limit',sql.Int,pageSize).query(`SELECT a.AuditLogId AS id,
      COALESCE(u.FullName,'System') AS actorName,COALESCE(r.Code,'system') AS actorRole,a.ActionCode AS action,a.EntityType AS entityType,a.EntityId AS entityId,a.CreatedAt AS createdAt
      FROM dbo.AuditLogs a LEFT JOIN dbo.Users u ON u.UserId=a.ActorUserId LEFT JOIN dbo.Roles r ON r.RoleId=u.RoleId
      WHERE (@action IS NULL OR a.ActionCode=@action) AND (@search IS NULL OR a.ActionCode LIKE @search OR a.EntityType LIKE @search OR a.EntityId LIKE @search OR u.FullName LIKE @search)
      AND (@from IS NULL OR a.CreatedAt>=@from) AND (@to IS NULL OR a.CreatedAt<@to)
      ORDER BY a.CreatedAt DESC,a.AuditLogId DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
    res.json({items:items.recordset,page,pageSize,totalCount:Number(count.recordset[0].totalCount)});
  }catch(error){next(error);}
});

function serviceCode(name){
  const base=String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64);
  return base||`service-${crypto.randomBytes(4).toString('hex')}`;
}
function validateService(body){
  const e={}; const name=String(body?.name||'').trim(),desc=body?.description==null?null:String(body.description).trim(),price=Number(body?.pricePerKg),hours=Number(body?.turnaroundHours);
  if(name.length<2||name.length>100)e.name=['Enter a service name between 2 and 100 characters.'];
  if(desc&&desc.length>1000)e.description=['Description must be 1000 characters or fewer.'];
  if(!Number.isFinite(price)||price<0||price>100000)e.pricePerKg=['Enter a price from 0 to 100000.'];
  if(!Number.isInteger(hours)||hours<1||hours>720)e.turnaroundHours=['Enter a turnaround from 1 to 720 hours.'];
  return {e,name,description:desc||null,price,hours};
}
async function auditService(pool,actor,id,action,data){
  await pool.request().input('actor',sql.BigInt,actor).input('id',sql.NVarChar(100),String(id)).input('action',sql.NVarChar(80),action)
    .input('json',sql.NVarChar(sql.MAX),JSON.stringify(data)).input('now',sql.DateTimeOffset,new Date())
    .query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,AfterJson,CreatedAt) VALUES(@actor,@action,'Service',@id,@json,@now)");
}
function toService(row){return {id:Number(row.ServiceId),code:row.Code,name:row.Name,description:row.Description,pricePerKg:Number(row.PricePerKg),turnaroundHours:row.TurnaroundHours,isActive:row.IsActive};}

router.get('/owner/services',async(_req,res,next)=>{try{const rows=await(await getPool()).request().query('SELECT ServiceId,Code,Name,Description,PricePerKg,TurnaroundHours,IsActive FROM dbo.Services ORDER BY Name');res.json(rows.recordset.map(toService));}catch(error){next(error);}});
router.post('/owner/services',async(req,res,next)=>{
  try{
    const {e,name,description,price,hours}=validateService(req.body);if(Object.keys(e).length)return res.status(400).json({errors:e});
    const pool=await getPool();let code=serviceCode(name);const duplicate=await pool.request().input('name',sql.NVarChar(100),name).query('SELECT TOP 1 1 AS Found FROM dbo.Services WHERE Name=@name');
    if(duplicate.recordset.length)return res.status(409).json({error:'A service with that name already exists.'});
    for(let suffix=2;(await pool.request().input('code',sql.NVarChar(64),code).query('SELECT TOP 1 1 AS Found FROM dbo.Services WHERE Code=@code')).recordset.length;suffix++)code=`${serviceCode(name).slice(0,58)}-${suffix}`;
    const now=new Date();const row=(await pool.request().input('code',sql.NVarChar(64),code).input('name',sql.NVarChar(100),name).input('desc',sql.NVarChar(1000),description)
      .input('price',sql.Decimal(10,2),price).input('hours',sql.Int,hours).input('now',sql.DateTimeOffset,now)
      .query('INSERT dbo.Services(Code,Name,Description,PricePerKg,TurnaroundHours,IsActive,CreatedAt,UpdatedAt) OUTPUT INSERTED.* VALUES(@code,@name,@desc,@price,@hours,1,@now,@now)')).recordset[0];
    await auditService(pool,req.user.UserId,row.ServiceId,'service.created',{code,name,pricePerKg:price,turnaroundHours:hours,isActive:true});res.status(201).json(toService(row));
  }catch(error){next(error);}
});
router.patch('/owner/services/:id',async(req,res,next)=>{
  try{
    const id=Number(req.params.id),{e,name,description,price,hours}=validateService(req.body);if(!Number.isSafeInteger(id))return res.status(404).json({error:'Service not found.'});if(Object.keys(e).length)return res.status(400).json({errors:e});
    const pool=await getPool();const existing=(await pool.request().input('id',sql.Int,id).query('SELECT * FROM dbo.Services WHERE ServiceId=@id')).recordset[0];if(!existing)return res.status(404).json({error:'Service not found.'});
    const duplicate=await pool.request().input('id',sql.Int,id).input('name',sql.NVarChar(100),name).query('SELECT TOP 1 1 AS Found FROM dbo.Services WHERE ServiceId<>@id AND Name=@name');if(duplicate.recordset.length)return res.status(409).json({error:'A service with that name already exists.'});
    const row=(await pool.request().input('id',sql.Int,id).input('name',sql.NVarChar(100),name).input('desc',sql.NVarChar(1000),description).input('price',sql.Decimal(10,2),price).input('hours',sql.Int,hours)
      .query('UPDATE dbo.Services SET Name=@name,Description=@desc,PricePerKg=@price,TurnaroundHours=@hours,UpdatedAt=SYSDATETIMEOFFSET() OUTPUT INSERTED.* WHERE ServiceId=@id')).recordset[0];
    await auditService(pool,req.user.UserId,id,'service.updated',{name,description,pricePerKg:price,turnaroundHours:hours});res.json(toService(row));
  }catch(error){next(error);}
});
router.patch('/owner/services/:id/active',async(req,res,next)=>{
  try{
    const id=Number(req.params.id),active=req.body?.isActive;if(!Number.isSafeInteger(id)||typeof active!=='boolean')return res.status(400).json({error:'Provide a valid service and active state.'});
    const pool=await getPool();const current=(await pool.request().input('id',sql.Int,id).query('SELECT * FROM dbo.Services WHERE ServiceId=@id')).recordset[0];if(!current)return res.status(404).json({error:'Service not found.'});
    const count=await pool.request().query('SELECT COUNT(*) AS activeCount FROM dbo.Services WHERE IsActive=1');if(!active&&current.IsActive&&count.recordset[0].activeCount<=1)return res.status(409).json({error:'Keep at least one service active.'});
    const row=(await pool.request().input('id',sql.Int,id).input('active',sql.Bit,active).query('UPDATE dbo.Services SET IsActive=@active,UpdatedAt=SYSDATETIMEOFFSET() OUTPUT INSERTED.* WHERE ServiceId=@id')).recordset[0];
    await auditService(pool,req.user.UserId,id,active?'service.activated':'service.deactivated',{isActive:active});res.json(toService(row));
  }catch(error){next(error);}
});
router.delete('/owner/services/:id',async(req,res,next)=>{
  try{
    const id=Number(req.params.id);if(!Number.isSafeInteger(id))return res.status(404).json({error:'Service not found.'});const pool=await getPool();
    const current=(await pool.request().input('id',sql.Int,id).query('SELECT * FROM dbo.Services WHERE ServiceId=@id')).recordset[0];if(!current)return res.status(404).json({error:'Service not found.'});
    const used=await pool.request().input('id',sql.Int,id).query('SELECT TOP 1 1 AS Used FROM dbo.Orders WHERE ServiceId=@id');if(used.recordset.length)return res.status(409).json({error:'This service is used by existing orders. Deactivate it instead to preserve order history.'});
    const count=await pool.request().query('SELECT COUNT(*) AS activeCount FROM dbo.Services WHERE IsActive=1');if(current.IsActive&&count.recordset[0].activeCount<=1)return res.status(409).json({error:'Keep at least one service active.'});
    await auditService(pool,req.user.UserId,id,'service.deleted',{name:current.Name,code:current.Code,pricePerKg:current.PricePerKg});await pool.request().input('id',sql.Int,id).query('DELETE dbo.Services WHERE ServiceId=@id');res.status(204).end();
  }catch(error){next(error);}
});

router.get('/owner/reports',async(req,res,next)=>{
  try{
    const endStr=String(req.query.to||new Date().toISOString().slice(0,10)),startStr=String(req.query.from||new Date(Date.now()-29*86400000).toISOString().slice(0,10));
    const start=new Date(`${startStr}T00:00:00Z`),end=new Date(`${endStr}T00:00:00Z`);
    if(Number.isNaN(start.valueOf())||Number.isNaN(end.valueOf())||end<start)return res.status(400).json({errors:{to:['End date must be on or after the start date.']}});
    const days=Math.floor((end-start)/86400000);if(days>365)return res.status(400).json({errors:{range:['Choose a date range of no more than 366 days.']}});
    const pool=await getPool();const data=await pool.request().input('from',sql.DateTimeOffset,start).input('to',sql.DateTimeOffset,new Date(end.getTime()+86400000)).query(`
      SELECT o.OrderId,o.OrderCode,o.CreatedAt,o.CustomerNameSnapshot,o.CustomerPhoneSnapshot,o.ServiceNameSnapshot,o.EstimatedWeightKg,o.ActualWeightKg,o.PricePerKgSnapshot,
      o.PreferredPaymentMethod,s.Name AS Status,o.ReleasedAt,
      (SELECT SUM(p.Amount) FROM dbo.Payments p WHERE p.OrderId=o.OrderId AND p.Status='confirmed') AS PaidAmount,
      (SELECT TOP 1 p.Status FROM dbo.Payments p WHERE p.OrderId=o.OrderId ORDER BY p.CreatedAt DESC) AS PaymentStatus,
      (SELECT TOP 1 p.Reference FROM dbo.Payments p WHERE p.OrderId=o.OrderId ORDER BY p.CreatedAt DESC) AS PaymentReference,
      (SELECT SUM(a.PriceSnapshot) FROM dbo.OrderAddOns a WHERE a.OrderId=o.OrderId) AS AddOnTotal,
      (SELECT MIN(h.ChangedAt) FROM dbo.OrderStatusHistory h WHERE h.OrderId=o.OrderId) AS SubmittedAt
      FROM dbo.Orders o JOIN dbo.OrderStatuses s ON s.OrderStatusId=o.OrderStatusId WHERE o.CreatedAt>=@from AND o.CreatedAt<@to`);
    const orders=data.recordset;const buckets=[];for(let d=new Date(start);d<=end;d.setUTCDate(d.getUTCDate()+1)){const key=d.toISOString().slice(0,10);const rows=orders.filter(o=>new Date(o.CreatedAt).toISOString().slice(0,10)===key);buckets.push({date:key,orders:rows.length,confirmedIncome:roundMoney(rows.reduce((s,o)=>s+Number(o.PaidAmount||0),0))});}
    const durations=orders.filter(o=>o.ReleasedAt&&o.SubmittedAt).map(o=>(new Date(o.ReleasedAt)-new Date(o.SubmittedAt))/3600000).filter(n=>n>=0);
    const statuses=Object.values(orders.reduce((map,o)=>{map[o.Status]??={status:o.Status,count:0};map[o.Status].count++;return map;},{}));
    res.json({from:startStr,to:endStr,totals:{orders:orders.length,confirmedIncome:roundMoney(orders.reduce((s,o)=>s+Number(o.PaidAmount||0),0)),averageProcessingHours:durations.length?Math.round(durations.reduce((a,b)=>a+b,0)/durations.length*10)/10:null,releasedOrders:orders.filter(o=>o.ReleasedAt).length},statusCounts:statuses,buckets,
      orders:orders.sort((a,b)=>new Date(b.CreatedAt)-new Date(a.CreatedAt)).map(o=>({id:o.OrderCode,customer:o.CustomerNameSnapshot,phone:o.CustomerPhoneSnapshot,service:o.ServiceNameSnapshot,
        weight:Number(o.ActualWeightKg??o.EstimatedWeightKg),total:Number(o.PaidAmount??(Number(o.PricePerKgSnapshot)*Number(o.ActualWeightKg??o.EstimatedWeightKg)+Number(o.AddOnTotal||0))),status:o.Status,
        payment:{method:o.PreferredPaymentMethod,state:o.PaymentStatus||'unpaid',reference:o.PaymentReference||null},createdAt:o.CreatedAt,releasedAt:o.ReleasedAt}))});
  }catch(error){next(error);}
});

export default router;
