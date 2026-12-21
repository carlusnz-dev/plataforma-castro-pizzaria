import type { AuthPrincipalDto, MembershipRole } from '@castro-pizzaria/contracts';
export type AuthPrincipal = AuthPrincipalDto;
export type Role = MembershipRole;
export type AuthTokenPair = { accessToken: string; accessTokenExpiresAt: string; refreshToken: string; principal: AuthPrincipal };
export type AuditContext = { ipAddress?: string; userAgent?: string };
