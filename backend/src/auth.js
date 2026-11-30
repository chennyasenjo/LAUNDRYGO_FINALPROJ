import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPool, sql } from './db.js';

export const COOKIE_NAME = 'LaundryGo.Auth';
const COOKIE_MAX_AGE = 12 * 60 * 60 * 1000;

export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase() || null;
}

export function normalizePhone(value) {
  if (!value) return null;
  const phone = String(value).trim().replace(/[\s()\-]/g, '');
  return phone.startsWith('+63') ? `0${phone.slice(3)}` : phone;
}

export function normalizeIdentifier(value) {
  const text = String(value || '').trim();
  return text.includes('@') ? normalizeEmail(text) : normalizePhone(text);
}

export function authUser(row) {
  return {
    id: Number(row.UserId), name: row.FullName, email: row.Email, phone: row.Phone,
    role: row.RoleCode, address: row.Address ?? null, createdAt: row.CreatedAt ?? null,
  };
}

// Verify the existing PBKDF2 password format during migration; successful logins are re-hashed with bcrypt.
export async function verifyPassword(encoded, password) {
  if (String(encoded).startsWith('$2')) return bcrypt.compare(password, encoded);
  try {
    const hash = Buffer.from(encoded, 'base64');
    if (hash.length < 1 + 4 + 4 + 4 || hash[0] !== 1) return false;
    const prf = hash.readUInt32BE(1);
    const iterations = hash.readUInt32BE(5);
    const saltLength = hash.readUInt32BE(9);
    const salt = hash.subarray(13, 13 + saltLength);
    const expected = hash.subarray(13 + saltLength);
    const digest = prf === 2 ? 'sha512' : prf === 1 ? 'sha256' : null;
    if (!digest || !iterations || !salt.length || !expected.length) return false;
    const actual = await new Promise((resolve, reject) => crypto.pbkdf2(password, salt, iterations, expected.length, digest,
      (error, value) => error ? reject(error) : resolve(value)));
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function signIn(res, row, rememberMe = false) {
  const secret = process.env.AUTH_JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('AUTH_JWT_SECRET must contain at least 32 characters.');
  const duration = rememberMe ? '14d' : '12h';
  const token = jwt.sign({ role: row.RoleCode, name: row.FullName, stamp: row.SecurityStamp }, secret, {
    subject: String(row.UserId), expiresIn: duration, issuer: 'LaundryGo', audience: 'LaundryGo.Web',
  });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
    path: '/', maxAge: rememberMe ? 14 * 24 * 60 * 60 * 1000 : COOKIE_MAX_AGE,
  });
}

export function signOut(res) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' });
}

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' });
  try {
    const claims = jwt.verify(token, process.env.AUTH_JWT_SECRET, { issuer: 'LaundryGo', audience: 'LaundryGo.Web' });
    const pool = await getPool();
    const result = await pool.request().input('id', sql.BigInt, claims.sub).query(`
      SELECT u.UserId,u.FullName,u.Email,u.Phone,u.Address,u.IsActive,u.SecurityStamp,r.Code AS RoleCode,u.CreatedAt
      FROM dbo.Users u JOIN dbo.Roles r ON r.RoleId=u.RoleId WHERE u.UserId=@id`);
    const user = result.recordset[0];
    if (!user || !user.IsActive || user.SecurityStamp !== claims.stamp) {
      signOut(res);
      return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
    }
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      signOut(res);
      return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
    }
    next(error);
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => roles.includes(req.user?.RoleCode)
    ? next()
    : res.status(403).json({ error: 'You do not have permission to perform this action.' });
}

export async function logAudit(actorUserId, actionCode, entityType, entityId = null, after = null) {
  const pool = await getPool();
  await pool.request()
    .input('actor', sql.BigInt, actorUserId ?? null)
    .input('action', sql.NVarChar(80), actionCode)
    .input('type', sql.NVarChar(80), entityType)
    .input('id', sql.NVarChar(100), entityId == null ? null : String(entityId))
    .input('after', sql.NVarChar(sql.MAX), after == null ? null : JSON.stringify(after))
    .input('at', sql.DateTimeOffset, new Date())
    .query('INSERT dbo.AuditLogs(ActorUserId,ActionCode,EntityType,EntityId,AfterJson,CreatedAt) VALUES(@actor,@action,@type,@id,@after,@at)');
}
