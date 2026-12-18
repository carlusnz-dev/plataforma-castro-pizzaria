export type AuthErrorCode = 'INVALID_CREDENTIALS' | 'ESTABLISHMENT_REQUIRED' | 'UNAUTHENTICATED' | 'TOKEN_EXPIRED' | 'FORBIDDEN' | 'RATE_LIMITED' | 'VALIDATION_ERROR' | 'NOT_FOUND';
export class AuthError extends Error { constructor(public readonly code: AuthErrorCode) { super(code); this.name = 'AuthError'; } }
