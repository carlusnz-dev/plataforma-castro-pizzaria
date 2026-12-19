import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
export const generateRefreshToken = () => randomBytes(32).toString('base64url');
export const hashRefreshToken = (raw: string) => createHash('sha256').update(raw).digest('hex');
export function signCsrfToken(sessionId: string, secret: string): string { const nonce = randomBytes(32).toString('base64url'); const signature = createHmac('sha256', secret).update(`${sessionId}.${nonce}`).digest('base64url'); return `${nonce}.${signature}`; }
export function verifyCsrfToken(token: string, sessionId: string, secret: string): boolean { const parts = token.split('.'); if (parts.length !== 2 || !parts.every(part => /^[A-Za-z0-9_-]{43}$/.test(part))) return false; const expected = createHmac('sha256', secret).update(`${sessionId}.${parts[0]}`).digest(); const actual = Buffer.from(parts[1]!, 'base64url'); return actual.length === expected.length && timingSafeEqual(actual, expected); }
