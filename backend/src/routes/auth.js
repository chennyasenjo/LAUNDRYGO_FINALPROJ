import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { getPool, sql } from '../db.js';
import { authUser, logAudit, normalizeEmail, normalizeIdentifier, normalizePhone, requireAuth, signIn, signOut, verifyPassword } from '../auth.js';
import { rateLimit } from '../security.js';

const router = Router();
const loginLimit = rateLimit({ name: 'auth-login', limit: 10, windowMs: 15 * 60_000 });
const registerLimit = rateLimit({ name: 'auth-register', limit: 5, windowMs: 60 * 60_000 });
const resetLimit = rateLimit({ name: 'password-reset', limit: 5, windowMs: 15 * 60_000 });
const bootstrapLimit = rateLimit({ name: 'owner-bootstrap', limit: 5, windowMs: 15 * 60_000 });
const dummyHash = bcrypt.hashSync('not-a-real-password', 10);

function validatePassword(password) {
  return typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password, 'utf8') <= 72
    && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
}

function validateRegistration(body) {
  const errors = {};
  const name = String(body.name || '').trim();
  const email = normalizeEmail(body.email);
  const phone = normalizePhone(body.phone);
  const address = String(body.address || '').trim();
  if (!name || name.length > 120) errors.name = ['Enter a name up to 120 characters.'];
  if (!email && !phone) errors.email = ['Enter an email address or phone number.'];
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) errors.email = ['Enter a valid email address.'];
  if (phone && (phone.length > 32 || !/^\+?\d{7,16}$/.test(phone))) errors.phone = ['Enter a valid phone number.'];
  if (!address || address.length > 500) errors.address = ['Enter an address up to 500 characters.'];
  if (!validatePassword(body.password)) errors.password = ['Use at least 8 characters, no more than 72 UTF-8 bytes, and include an uppercase letter, lowercase letter, and number.'];
  return { errors, name, email, phone, address };
}

router.post('/register', registerLimit, async (req, res, next) => {
  try {
    const { errors, name, email, phone, address } = validateRegistration(req.body || {});
    if (Object.keys(errors).length) return res.status(400).json({ errors, title: 'One or more validation errors occurred.' });
    const pool = await getPool();
    const exists = await pool.request().input('email', sql.NVarChar(254), email).input('phone', sql.NVarChar(32), phone)
      .query('SELECT TOP 1 1 AS Found FROM dbo.Users WHERE (@email IS NOT NULL AND Email=@email) OR (@phone IS NOT NULL AND Phone=@phone)');
    if (exists.recordset.length) return res.status(409).json({ error: 'An account already uses that email or phone number.' });
    const role = await pool.request().query("SELECT RoleId FROM dbo.Roles WHERE Code='customer'");
    if (!role.recordset[0]) return res.status(500).json({ error: 'Customer role is not configured.' });
    const hash = await bcrypt.hash(req.body.password, 12);
    const now = new Date();
    const transaction = new sql.Transaction(pool);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try {
      const inserted = await new sql.Request(transaction)
        .input('role', sql.Int, role.recordset[0].RoleId)
        .input('email', sql.NVarChar(254), email).input('phone', sql.NVarChar(32), phone)
        .input('hash', sql.NVarChar(512), hash).input('name', sql.NVarChar(120), name)
        .input('address', sql.NVarChar(500), address).input('now', sql.DateTimeOffset, now)
        .query(`INSERT dbo.Users(RoleId,Email,Phone,PasswordHash,FullName,Address,SecurityStamp,IsActive,CreatedAt,UpdatedAt)
          OUTPUT INSERTED.UserId,INSERTED.FullName,INSERTED.Email,INSERTED.Phone,INSERTED.Address,INSERTED.CreatedAt,INSERTED.SecurityStamp
          VALUES(@role,@email,@phone,@hash,@name,@address,NEWID(),1,@now,@now)`);
      const user = inserted.recordset[0];
      await new sql.Request(transaction).input('actor', sql.BigInt, user.UserId).input('now', sql.DateTimeOffset, now)
        .query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,CreatedAt) VALUES(@actor,'auth.registered','User',CONVERT(nvarchar(100),@actor),@now)");
      await transaction.commit();
      return res.status(201).json(authUser({ ...user, RoleCode: 'customer' }));
    } catch (error) {
      await transaction.rollback();
      if (error.number === 2601 || error.number === 2627) return res.status(409).json({ error: 'An account already uses that email or phone number.' });
      throw error;
    }
  } catch (error) { next(error); }
});

router.post('/login', loginLimit, async (req, res, next) => {
  try {
    if (!req.body?.identifier?.trim() || typeof req.body?.password !== 'string' || !req.body.password) {
      return res.status(400).json({ errors: { credentials: ['Enter your email or phone number and password.'] } });
    }
    const identifier = normalizeIdentifier(req.body.identifier);
    const pool = await getPool();
    const result = await pool.request().input('id', sql.NVarChar(254), identifier).query(`
      SELECT u.UserId,u.FullName,u.Email,u.Phone,u.Address,u.PasswordHash,u.SecurityStamp,u.IsActive,u.CreatedAt,r.Code AS RoleCode
      FROM dbo.Users u JOIN dbo.Roles r ON r.RoleId=u.RoleId WHERE u.Email=@id OR u.Phone=@id`);
    const row = result.recordset[0];
    const validPassword = row ? await verifyPassword(row.PasswordHash, req.body.password) : await bcrypt.compare(req.body.password, dummyHash);
    if (!row || !row.IsActive || !validPassword) {
      await pool.request().input('now', sql.DateTimeOffset, new Date()).query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,CreatedAt) VALUES(NULL,'auth.login_failed','Security',@now)");
      return res.status(401).json({ error: 'Invalid email/phone or password.' });
    }
    if (!String(row.PasswordHash).startsWith('$2')) {
      const newHash = await bcrypt.hash(req.body.password, 12);
      await pool.request().input('id', sql.BigInt, row.UserId).input('hash', sql.NVarChar(512), newHash)
        .query('UPDATE dbo.Users SET PasswordHash=@hash,UpdatedAt=SYSDATETIMEOFFSET() WHERE UserId=@id');
      row.PasswordHash = newHash;
    }
    await pool.request().input('actor', sql.BigInt, row.UserId).input('now', sql.DateTimeOffset, new Date())
      .query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,CreatedAt) VALUES(@actor,'auth.login','User',CONVERT(nvarchar(100),@actor),@now)");
    signIn(res, row, req.body.rememberMe === true);
    return res.json(authUser(row));
  } catch (error) { next(error); }
});

router.post('/owner/setup', bootstrapLimit, async (req, res, next) => {
  try {
    const configured = process.env.OWNER_BOOTSTRAP_KEY;
    const supplied = String(req.get('x-owner-bootstrap-key') || '');
    if (!configured || Buffer.byteLength(configured) < 32) return res.status(503).json({ error: 'Owner bootstrap is not configured. Contact the administrator.' });
    const a=Buffer.from(configured), b=Buffer.from(supplied);
    if (a.length!==b.length || !crypto.timingSafeEqual(a,b)) return res.status(401).json({ error: 'Invalid bootstrap key.' });
    const { errors,name,email,phone }=validateRegistration({...req.body,address:'owner-setup-placeholder'});
    delete errors.address;
    if(Object.keys(errors).length)return res.status(400).json({errors,title:'One or more validation errors occurred.'});
    const pool=await getPool();
    const transaction=new sql.Transaction(pool);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try{
      const existing=await new sql.Request(transaction).query("SELECT TOP 1 1 AS Existing FROM dbo.Users u JOIN dbo.Roles r ON r.RoleId=u.RoleId WHERE r.Code='owner'");
      if(existing.recordset.length){await transaction.rollback();return res.status(409).json({error:'An owner account already exists. Ask an owner to manage accounts.'});}
      const duplicate=await new sql.Request(transaction).input('email',sql.NVarChar(254),email).input('phone',sql.NVarChar(32),phone)
        .query('SELECT TOP 1 1 AS Found FROM dbo.Users WHERE (@email IS NOT NULL AND Email=@email) OR (@phone IS NOT NULL AND Phone=@phone)');
      if(duplicate.recordset.length){await transaction.rollback();return res.status(409).json({error:'An account already uses that email or phone number.'});}
      const role=await new sql.Request(transaction).query("SELECT RoleId FROM dbo.Roles WHERE Code='owner'");
      const now=new Date(),hash=await bcrypt.hash(req.body.password,12);
      const created=await new sql.Request(transaction).input('role',sql.Int,role.recordset[0].RoleId).input('email',sql.NVarChar(254),email).input('phone',sql.NVarChar(32),phone)
        .input('hash',sql.NVarChar(512),hash).input('name',sql.NVarChar(120),name).input('now',sql.DateTimeOffset,now)
        .query(`INSERT dbo.Users(RoleId,Email,Phone,PasswordHash,FullName,SecurityStamp,IsActive,CreatedAt,UpdatedAt)
          OUTPUT INSERTED.UserId,INSERTED.FullName,INSERTED.Email,INSERTED.Phone,INSERTED.CreatedAt VALUES(@role,@email,@phone,@hash,@name,NEWID(),1,@now,@now)`);
      const user=created.recordset[0];
      await new sql.Request(transaction).input('actor',sql.BigInt,user.UserId).input('now',sql.DateTimeOffset,now)
        .query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,CreatedAt) VALUES(@actor,'account.owner_bootstrapped','User',CONVERT(nvarchar(100),@actor),@now)");
      await transaction.commit();return res.status(201).json(authUser({...user,RoleCode:'owner'}));
    }catch(error){await transaction.rollback();if([2601,2627].includes(error.number))return res.status(409).json({error:'An account already uses that email or phone number.'});throw error;}
  }catch(error){next(error);}
});

router.get('/me', requireAuth, (req, res) => res.json(authUser(req.user)));
router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const pool = await getPool();
    await pool.request().input('id', sql.BigInt, req.user.UserId)
      .input('stamp', sql.UniqueIdentifier, crypto.randomUUID())
      .query('UPDATE dbo.Users SET SecurityStamp=@stamp,UpdatedAt=SYSDATETIMEOFFSET() WHERE UserId=@id');
    await logAudit(req.user.UserId, 'auth.logout', 'User', req.user.UserId);
    signOut(res);
    return res.status(204).end();
  } catch (error) { next(error); }
});

router.get('/customer/profile', requireAuth, (req, res) => {
  if (req.user.RoleCode !== 'customer') return res.status(403).json({ error: 'You do not have permission to perform this action.' });
  res.json(authUser(req.user));
});

router.patch('/customer/profile', requireAuth, async (req, res, next) => {
  try {
    if (req.user.RoleCode !== 'customer') return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    const name = String(req.body?.name || '').trim();
    const phone = normalizePhone(req.body?.phone);
    const address = String(req.body?.address || '').trim();
    const errors = {};
    if (!name || name.length > 120) errors.name = ['Enter a name up to 120 characters.'];
    if (phone && (phone.length > 32 || !/^\+?\d{7,16}$/.test(phone))) errors.phone = ['Enter a valid phone number.'];
    if (!address || address.length > 500) errors.address = ['Enter an address up to 500 characters.'];
    if (Object.keys(errors).length) return res.status(400).json({ errors, title: 'One or more validation errors occurred.' });
    const pool = await getPool();
    if (phone) {
      const duplicate = await pool.request().input('id', sql.BigInt, req.user.UserId).input('phone', sql.NVarChar(32), phone)
        .query('SELECT TOP 1 1 AS Found FROM dbo.Users WHERE UserId<>@id AND Phone=@phone');
      if (duplicate.recordset.length) return res.status(409).json({ error: 'That phone number is already in use.' });
    }
    await pool.request().input('id', sql.BigInt, req.user.UserId).input('name', sql.NVarChar(120), name)
      .input('phone', sql.NVarChar(32), phone).input('address', sql.NVarChar(500), address)
      .query('UPDATE dbo.Users SET FullName=@name,Phone=@phone,Address=@address,UpdatedAt=SYSDATETIMEOFFSET() WHERE UserId=@id');
    const updated = await pool.request().input('id', sql.BigInt, req.user.UserId).query(`
      SELECT u.UserId,u.FullName,u.Email,u.Phone,u.Address,u.CreatedAt,r.Code AS RoleCode
      FROM dbo.Users u JOIN dbo.Roles r ON r.RoleId=u.RoleId WHERE u.UserId=@id`);
    return res.json(authUser(updated.recordset[0]));
  } catch (error) { next(error); }
});

const resetMessage = 'If the account and selected contact method match, a verification code will be sent.';
function resetHash(userId, code, salt, pepper) {
  return crypto.createHmac('sha256', pepper).update(`${userId}:${salt.toString('base64')}:${code}`).digest('hex').toUpperCase();
}
function fixedEqualHex(a, b) {
  const left=Buffer.from(String(a||''),'hex'),right=Buffer.from(String(b||''),'hex');
  return left.length===right.length && left.length>0 && crypto.timingSafeEqual(left,right);
}
function resetDeliveryConfigured(channel) {
  if(channel==='email') return Boolean(process.env.EMAIL_SMTP_HOST&&process.env.EMAIL_FROM&&process.env.EMAIL_SMTP_PORT);
  return Boolean(process.env.TWILIO_ACCOUNT_SID&&process.env.TWILIO_AUTH_TOKEN&&process.env.TWILIO_FROM_NUMBER);
}
async function sendResetCode(channel,destination,code) {
  if(channel==='email') {
    const transport=nodemailer.createTransport({host:process.env.EMAIL_SMTP_HOST,port:Number(process.env.EMAIL_SMTP_PORT),secure:process.env.EMAIL_SMTP_SECURE==='true',
      auth:process.env.EMAIL_SMTP_USERNAME?{user:process.env.EMAIL_SMTP_USERNAME,pass:process.env.EMAIL_SMTP_PASSWORD}:undefined});
    await transport.sendMail({from:process.env.EMAIL_FROM,to:destination,subject:'LaundryGo password reset code',text:`Your LaundryGo password reset code is ${code}. It expires in 10 minutes. If you did not request this, ignore this message.`});
    return;
  }
  const sid=process.env.TWILIO_ACCOUNT_SID;
  const auth=Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
  const body=new URLSearchParams({To:destination,From:process.env.TWILIO_FROM_NUMBER,Body:`Your LaundryGo password reset code is ${code}. It expires in 10 minutes.`});
  const response=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,{method:'POST',headers:{Authorization:`Basic ${auth}`,'Content-Type':'application/x-www-form-urlencoded'},body});
  if(!response.ok) throw new Error(`SMS provider returned ${response.status}.`);
}

router.post('/password-reset/request', resetLimit, async (req, res, next) => {
  try {
    const channel=String(req.body?.channel||'').trim().toLowerCase();
    if(!['email','sms'].includes(channel))return res.status(400).json({errors:{channel:['Choose email or SMS.']}});
    const pepper=process.env.PASSWORD_RESET_CODE_PEPPER;
    if(!pepper||Buffer.byteLength(pepper)<32||!resetDeliveryConfigured(channel))return res.status(503).json({error:'Password reset delivery is not configured. Contact the administrator.'});
    const raw=String(req.body?.identifier||'').trim();
    if(!raw||raw.length>254)return res.status(400).json({errors:{identifier:['Enter the email address or phone number on the account.']}});
    const identifier=normalizeIdentifier(raw),pool=await getPool();
    const userResult=await pool.request().input('identifier',sql.NVarChar(254),identifier)
      .query(`SELECT TOP 1 u.UserId,u.Email,u.Phone FROM dbo.Users u WHERE u.IsActive=1 AND ${channel==='email'?'u.Email':'u.Phone'}=@identifier`);
    const user=userResult.recordset[0];
    if(!user)return res.json({message:resetMessage});
    const destination=channel==='email'?user.Email:user.Phone;
    if(!destination)return res.json({message:resetMessage});
    const now=new Date(),salt=crypto.randomBytes(16),code=String(crypto.randomInt(0,1_000_000)).padStart(6,'0');
    const transaction=new sql.Transaction(pool);await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try{
      const previous=await new sql.Request(transaction).input('id',sql.BigInt,user.UserId).query('SELECT LastSentAt FROM dbo.PasswordResetTokens WITH (UPDLOCK,HOLDLOCK) WHERE UserId=@id');
      if(previous.recordset[0]&&now-new Date(previous.recordset[0].LastSentAt)<60_000){await transaction.rollback();return res.json({message:resetMessage});}
      await new sql.Request(transaction).input('id',sql.BigInt,user.UserId).input('channel',sql.NVarChar(8),channel).input('salt',sql.VarBinary(16),salt)
        .input('hash',sql.NVarChar(64),resetHash(user.UserId,code,salt,pepper)).input('expires',sql.DateTimeOffset,new Date(now.getTime()+10*60_000))
        .input('now',sql.DateTimeOffset,now).query(`MERGE dbo.PasswordResetTokens WITH (HOLDLOCK) AS target
          USING (SELECT @id AS UserId) AS source ON target.UserId=source.UserId
          WHEN MATCHED THEN UPDATE SET Channel=@channel,CodeSalt=@salt,CodeHash=@hash,ExpiresAt=@expires,LastSentAt=@now,Attempts=0
          WHEN NOT MATCHED THEN INSERT(UserId,Channel,CodeSalt,CodeHash,ExpiresAt,LastSentAt,Attempts) VALUES(@id,@channel,@salt,@hash,@expires,@now,0);`);
      await new sql.Request(transaction).input('id',sql.BigInt,user.UserId).input('now',sql.DateTimeOffset,now)
        .query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,CreatedAt) VALUES(@id,'auth.password_reset_requested','User',CONVERT(nvarchar(100),@id),@now)");
      await transaction.commit();
    }catch(error){await transaction.rollback();throw error;}
    try{await sendResetCode(channel,destination,code);}
    catch(error){
      await pool.request().input('id',sql.BigInt,user.UserId).query('DELETE dbo.PasswordResetTokens WHERE UserId=@id');
      console.error('Password reset delivery failed:',error.message);
      return res.status(503).json({error:"We couldn't send the verification code. Check the delivery provider settings and try again."});
    }
    return res.json({message:resetMessage});
  }catch(error){next(error);}
});

router.post('/password-reset/complete', resetLimit, async(req,res,next)=>{
  try{
    const channel=String(req.body?.channel||'').trim().toLowerCase(),code=String(req.body?.code||''),password=req.body?.newPassword,raw=String(req.body?.identifier||'').trim();
    if(!['email','sms'].includes(channel))return res.status(400).json({errors:{channel:['Choose email or SMS.']}});
    if(!/^\d{6}$/.test(code))return res.status(400).json({errors:{code:['Enter the 6-digit verification code.']}});
    if(typeof password!=='string'||password.length<8||Buffer.byteLength(password,'utf8')>72||!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/\d/.test(password))return res.status(400).json({errors:{newPassword:['Use at least 8 characters, no more than 72 UTF-8 bytes, and include an uppercase letter, lowercase letter, and number.']}});
    if(!raw||raw.length>254)return res.status(400).json({error:'The code is invalid or expired. Request a new code and try again.'});
    const pepper=process.env.PASSWORD_RESET_CODE_PEPPER;if(!pepper||Buffer.byteLength(pepper)<32)return res.status(503).json({error:'Password reset is not configured. Contact the administrator.'});
    const pool=await getPool(),identifier=normalizeIdentifier(raw);
    const target=await pool.request().input('id',sql.NVarChar(254),identifier).query(`SELECT TOP 1 u.UserId FROM dbo.Users u WHERE u.IsActive=1 AND ${channel==='email'?'u.Email':'u.Phone'}=@id`);
    if(!target.recordset[0])return res.status(400).json({error:'The code is invalid or expired. Request a new code and try again.'});
    const id=target.recordset[0].UserId,transaction=new sql.Transaction(pool);await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    try{
      const result=await new sql.Request(transaction).input('id',sql.BigInt,id).query('SELECT * FROM dbo.PasswordResetTokens WITH (UPDLOCK,HOLDLOCK) WHERE UserId=@id');
      const reset=result.recordset[0],now=new Date();
      if(!reset||reset.Channel!==channel||new Date(reset.ExpiresAt)<=now||reset.Attempts>=5){await transaction.rollback();return res.status(400).json({error:'The code is invalid or expired. Request a new code and try again.'});}
      if(!fixedEqualHex(resetHash(id,code,reset.CodeSalt,pepper),reset.CodeHash)){
        await new sql.Request(transaction).input('id',sql.BigInt,id).input('attempts',sql.Int,Math.min(Number(reset.Attempts)+1,5)).query('UPDATE dbo.PasswordResetTokens SET Attempts=@attempts WHERE UserId=@id');
        await transaction.commit();return res.status(400).json({error:'The code is invalid or expired. Request a new code and try again.'});
      }
      const hash=await bcrypt.hash(password,12);
      await new sql.Request(transaction).input('id',sql.BigInt,id).input('hash',sql.NVarChar(512),hash).input('stamp',sql.UniqueIdentifier,crypto.randomUUID()).input('now',sql.DateTimeOffset,now)
        .query('UPDATE dbo.Users SET PasswordHash=@hash,SecurityStamp=@stamp,UpdatedAt=@now WHERE UserId=@id');
      await new sql.Request(transaction).input('id',sql.BigInt,id).query('DELETE dbo.PasswordResetTokens WHERE UserId=@id');
      await new sql.Request(transaction).input('id',sql.BigInt,id).input('now',sql.DateTimeOffset,now).query("INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,CreatedAt) VALUES(@id,'auth.password_reset_completed','User',CONVERT(nvarchar(100),@id),@now)");
      await transaction.commit();return res.json({message:'Password reset successfully. You can now sign in.'});
    }catch(error){await transaction.rollback();throw error;}
  }catch(error){next(error);}
});

export default router;
