import { z } from 'zod';
import { AuthError } from './errors.js';
export const ACCESS_TOKEN_TTL_MS = 15 * 60_000;
export const SESSION_ABSOLUTE_TTL_MS = 30 * 24 * 60 * 60_000;
export const AUDIT_RETENTION_DAYS = 180;
export function normalizeUsername(value: string): string { const v = value.trim().toLowerCase(); if (!/^[a-z0-9][a-z0-9._-]{1,63}$/.test(v)) throw new AuthError('VALIDATION_ERROR'); return v; }
export function normalizeEmail(value: string): string { const v = value.trim().toLowerCase(); if (v.length > 254 || !z.email().safeParse(v).success) throw new AuthError('VALIDATION_ERROR'); return v; }
export function normalizeIdentifier(value: string): string { return value.includes('@') ? normalizeEmail(value) : normalizeUsername(value); }
export function normalizeSlug(value: string): string { const v = value.trim().toLowerCase(); if (v.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)) throw new AuthError('VALIDATION_ERROR'); return v; }
const common = new Set(['passwordpassword', 'password1234', '123456789012', '123456789012345', 'qwertyuiop12345', 'senha1234567890', '12345678901234567890']);
export function validateNewPassword(value: string, current: string): void { if ([...value].length < 12 || [...value].length > 128 || value === current || common.has(value.toLowerCase())) throw new AuthError('VALIDATION_ERROR'); }
export function computeAccessTokenExpiresAt(now: Date, sessionExpiresAt: Date): Date { return new Date(Math.min(now.getTime() + ACCESS_TOKEN_TTL_MS, sessionExpiresAt.getTime())); }
function clean(value: string | undefined, max: number): string | null { return value?.split('').filter(char => { const code = char.charCodeAt(0); return code >= 32 && code !== 127; }).join('').slice(0, max) || null; }
export function sanitizeIpAddress(value?: string): string | null { return clean(value, 64); }
export function sanitizeUserAgent(value?: string): string | null { return clean(value, 255); }
