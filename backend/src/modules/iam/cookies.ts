import type { Request, Response } from 'express';
import { signCsrfToken } from '../../infrastructure/iam/tokens.js';
import type { AuthTokenPair } from '../../dominio/iam/types.js';
export const refreshName = (secure: boolean) => secure ? '__Secure-CastroRefresh' : 'castro_refresh';
export const csrfName = (secure: boolean) => secure ? '__Host-CastroCsrf' : 'castro_csrf';
export function readCookie(req: Request, name: string): string | undefined { const part = req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith(`${name}=`)); if (!part) return undefined; try { return decodeURIComponent(part.slice(name.length + 1)); } catch { return undefined; } }
export function setAuthCookies(res: Response, pair: AuthTokenPair, secret: string, secure: boolean): void { const maxAge = Math.max(0, new Date(pair.principal.sessionExpiresAt).getTime() - Date.now()); res.cookie(refreshName(secure), pair.refreshToken, { httpOnly: true, sameSite: 'strict', secure, path: '/api/auth', maxAge }); res.cookie(csrfName(secure), signCsrfToken(pair.principal.sessionId, secret), { httpOnly: false, sameSite: 'strict', secure, path: '/', maxAge }); }
export function clearAuthCookies(res: Response, secure: boolean): void { res.clearCookie(refreshName(secure), { httpOnly: true, sameSite: 'strict', secure, path: '/api/auth' }); res.clearCookie(csrfName(secure), { httpOnly: false, sameSite: 'strict', secure, path: '/' }); }
