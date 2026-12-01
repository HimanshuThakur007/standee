import crypto from 'node:crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'standee-digital-signage-master-secret-key-2026';
const TOKEN_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface JwtPayload {
  userId: string;
  username: string;
  isSuperAdmin: boolean;
  iat: number;
  exp: number;
}

/**
 * Save password normally as plaintext (no encryption).
 */
export function hashPassword(password: string): string {
  return password;
}

/**
 * Verify a password against stored password (direct normal match, plus legacy scrypt fallback).
 */
export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!password || !stored) return false;
  if (typeof password !== 'string' || typeof stored !== 'string') return false;

  // Direct normal match
  if (password === stored) return true;

  // Legacy fallback if password was previously encrypted with scrypt
  if (stored.startsWith('scrypt:')) {
    try {
      const parts = stored.split(':');
      if (parts.length === 3) {
        const [, salt, expectedHash] = parts;
        const computedHash = crypto.scryptSync(password, salt, 64).toString('hex');
        return computedHash === expectedHash;
      }
    } catch {
      return false;
    }
  }

  return false;
}

function base64UrlEncode(str: string): string {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64').toString('utf8');
}

/**
 * Sign a new JWT token using HMAC-SHA256
 */
export function signJwt(payload: { userId: string; username: string; isSuperAdmin: boolean }): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    userId: payload.userId,
    username: payload.username,
    isSuperAdmin: payload.isSuperAdmin,
    iat: now,
    exp: now + TOKEN_EXPIRY_SECONDS,
  };

  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));

  const dataToSign = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(dataToSign)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${dataToSign}.${signature}`;
}

/**
 * Verify a JWT token and return its payload if valid and not expired.
 */
export function verifyJwt(token: string): JwtPayload | null {
  try {
    if (!token || typeof token !== 'string') return null;

    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, receivedSig] = parts;
    const dataToSign = `${encodedHeader}.${encodedPayload}`;

    const expectedSig = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(dataToSign)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    const expectedBuf = Buffer.from(expectedSig);
    const receivedBuf = Buffer.from(receivedSig);

    if (expectedBuf.length !== receivedBuf.length) return null;
    if (!crypto.timingSafeEqual(expectedBuf, receivedBuf)) return null;

    const payload: JwtPayload = JSON.parse(base64UrlDecode(encodedPayload));
    const now = Math.floor(Date.now() / 1000);

    if (payload.exp && payload.exp < now) {
      return null; // Expired token
    }

    return payload;
  } catch (err) {
    return null;
  }
}
