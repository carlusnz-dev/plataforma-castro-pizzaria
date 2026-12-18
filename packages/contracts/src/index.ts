import { z } from 'zod';

/** Contratos públicos explícitos entre API e interface; nunca expõem entidades Prisma. */
export const UuidSchema = z.uuid();

export const MembershipRoleSchema = z.enum([
  'OWNER',
  'ADMIN',
  'WAITER',
  'CASHIER',
  'KITCHEN',
]);

export const AuthEventTypeSchema = z.enum([
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'TOKEN_REFRESH',
  'TOKEN_REUSE_DETECTED',
  'LOGOUT',
  'PASSWORD_CHANGED',
  'SESSION_REVOKED',
]);

export const EstablishmentDtoSchema = z.strictObject({
  id: UuidSchema,
  name: z.string().min(1).max(160),
  slug: z.string().min(1).max(100),
});

export const AuthUserDtoSchema = z.strictObject({
  id: UuidSchema,
  name: z.string().min(1).max(120),
  username: z.string().min(2).max(64),
  email: z.email().max(254),
});

export const AuthPrincipalDtoSchema = z.strictObject({
  user: AuthUserDtoSchema,
  establishment: EstablishmentDtoSchema,
  role: MembershipRoleSchema,
  sessionId: UuidSchema,
  sessionExpiresAt: z.iso.datetime(),
});

export const LoginRequestSchema = z.strictObject({
  identifier: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(1024),
  establishmentSlug: z.string().trim().min(1).max(100).optional(),
});

export const ChangePasswordRequestSchema = z.strictObject({
  currentPassword: z.string().min(1).max(1024),
  newPassword: z.string().min(12).max(128),
});

export const AuthTokenResponseSchema = z.strictObject({
  data: z.strictObject({
    accessToken: z.string().min(1),
    accessTokenExpiresAt: z.iso.datetime(),
    principal: AuthPrincipalDtoSchema,
  }),
});

export const AuthMeResponseSchema = z.strictObject({
  data: z.strictObject({
    principal: AuthPrincipalDtoSchema,
  }),
});

export const EmptySuccessResponseSchema = z.strictObject({
  data: z.strictObject({}),
});

export const ApiErrorResponseSchema = z.strictObject({
  error: z.strictObject({
    code: z.string().min(1),
    message: z.string().min(1),
  }),
});

export const HealthResponseSchema = z.strictObject({
  data: z.strictObject({
    status: z.literal('ok'),
  }),
});

export type MembershipRole = z.infer<typeof MembershipRoleSchema>;
export type AuthEventType = z.infer<typeof AuthEventTypeSchema>;
export type EstablishmentDto = z.infer<typeof EstablishmentDtoSchema>;
export type AuthUserDto = z.infer<typeof AuthUserDtoSchema>;
export type AuthPrincipalDto = z.infer<typeof AuthPrincipalDtoSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;
export type AuthTokenResponse = z.infer<typeof AuthTokenResponseSchema>;
export type AuthMeResponse = z.infer<typeof AuthMeResponseSchema>;
export type EmptySuccessResponse = z.infer<typeof EmptySuccessResponseSchema>;
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
