import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { getAdminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { settings, users } from '../db/schema.ts';

const INITIAL_ADMIN_EMAILS = new Set(['services.mum@gmail.com']);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: string;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

// Password hashing via scrypt + random 16-byte salt
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

export function constantTimeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Signed HMAC-SHA256 stateless Bearer token (held in client memory only)
export function issueSessionToken(user: AuthenticatedUser): string {
  const payload = {
    uid: user.uid,
    email: user.email,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `swd.${encoded}.${sig}`;
}

function verifySessionToken(token: string): { uid: string; email: string; role: string } | null {
  if (!token.startsWith('swd.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!constantTimeStringEqual(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      uid?: string;
      email?: string;
      role?: string;
      exp?: number;
    };
    if (!payload.uid || !payload.email || !payload.exp || payload.exp < Date.now()) {
      return null;
    }
    return { uid: payload.uid, email: payload.email, role: payload.role || 'customer' };
  } catch {
    return null;
  }
}

// Simple in-memory per-IP rate limiter for auth & write routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    }
    bucket.count += 1;
    return next();
  };
}

export async function getSettingValue(key: string): Promise<string | null> {
  const rows = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return rows[0]?.value ?? null;
}

export async function setSettingValue(key: string, value: string): Promise<void> {
  await db
    .insert(settings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value, updatedAt: new Date() },
    });
}

export async function syncFirebaseUser(
  uid: string,
  email: string,
  name?: string,
  explicitRole?: string
): Promise<AuthenticatedUser> {
  const normalizedEmail = email.toLowerCase().trim();
  const defaultRole =
    explicitRole || (INITIAL_ADMIN_EMAILS.has(normalizedEmail) ? 'super_admin' : 'customer');

  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      const row = existing[0];
      if (
        (INITIAL_ADMIN_EMAILS.has(normalizedEmail) && row.role === 'customer') ||
        (explicitRole && row.role !== explicitRole)
      ) {
        const nextRole = explicitRole || 'super_admin';
        const [updated] = await db
          .update(users)
          .set({ role: nextRole, email: normalizedEmail, updatedAt: new Date() })
          .where(eq(users.id, row.id))
          .returning();
        return {
          id: updated.id,
          uid: updated.uid,
          email: updated.email,
          name: updated.name,
          phone: updated.phone,
          role: updated.role,
        };
      }
      return {
        id: row.id,
        uid: row.uid,
        email: row.email,
        name: row.name,
        phone: row.phone,
        role: row.role,
      };
    }

    const byEmail = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (byEmail.length > 0) {
      const row = byEmail[0];
      return {
        id: row.id,
        uid: row.uid,
        email: row.email,
        name: row.name,
        phone: row.phone,
        role: row.role,
      };
    }

    const [inserted] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        name: name?.trim() || normalizedEmail.split('@')[0],
        role: defaultRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: normalizedEmail, updatedAt: new Date() },
      })
      .returning();

    return {
      id: inserted.id,
      uid: inserted.uid,
      email: inserted.email,
      name: inserted.name,
      phone: inserted.phone,
      role: inserted.role,
    };
  } catch (error) {
    console.error('Failed to sync user in database:', error);
    throw new Error('Authentication sync failed.', { cause: error });
  }
}

async function resolveBearerToken(token: string): Promise<AuthenticatedUser | null> {
  // 1. Try local signed session token
  const local = verifySessionToken(token);
  if (local) {
    const rows = await db.select().from(users).where(eq(users.uid, local.uid)).limit(1);
    if (rows.length > 0 && rows[0].isActive) {
      const u = rows[0];
      return { id: u.id, uid: u.uid, email: u.email, name: u.name, phone: u.phone, role: u.role };
    }
    return null;
  }

  // 2. Try Firebase ID token if Firebase Admin is configured
  const adminAuth = await getAdminAuth();
  if (!adminAuth) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email) return null;
    return await syncFirebaseUser(decoded.uid, decoded.email, decoded.name);
  } catch {
    return null;
  }
}

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const user = await resolveBearerToken(token);
        if (user) req.user = user;
      } catch {
        // Proceed unauthenticated
      }
    }
  }
  return next();
};

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }
  try {
    const user = await resolveBearerToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    }
    req.user = user;
    return next();
  } catch (error) {
    console.error('Auth verification error:', error);
    return res.status(401).json({ error: 'Authentication failed. Please sign in again.' });
  }
};

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  return requireAuth(req, res, () => {
    if (!req.user || !['admin', 'super_admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Administrator access required.' });
    }
    return next();
  });
};
