import type { AuthPrincipal, AuthTokenPair, AuditContext } from './types.js';
export interface Clock { now(): Date }
export interface LoginRateLimiter { isBlocked(ip: string, identifier: string): boolean; failure(ip: string, identifier: string): void; reset(ip: string, identifier: string): void }
export interface AuthService {
  login(input: { identifier: string; password: string; establishmentSlug?: string } & AuditContext): Promise<AuthTokenPair>;
  refresh(refreshToken: string, context?: AuditContext): Promise<AuthTokenPair>;
  logout(input: { refreshToken?: string; accessToken?: string } & AuditContext): Promise<void>;
  verifyAccessToken(token: string): Promise<AuthPrincipal>;
  me(token: string): Promise<AuthPrincipal>;
  changePassword(principal: AuthPrincipal, currentPassword: string, newPassword: string, context?: AuditContext): Promise<void>;
  revokeSession(actor: AuthPrincipal, sessionId: string, context?: AuditContext): Promise<void>;
  sessionIdForRefresh(token: string): Promise<string | null>;
}
