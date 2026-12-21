import { DomainError, type DomainErrorCode } from '../errors.js';
export type AuthErrorCode = Extract<DomainErrorCode, 'INVALID_CREDENTIALS' | 'ESTABLISHMENT_REQUIRED' | 'UNAUTHENTICATED' | 'TOKEN_EXPIRED' | 'FORBIDDEN' | 'RATE_LIMITED' | 'VALIDATION_ERROR' | 'NOT_FOUND'>;
export class AuthError extends DomainError { constructor(code: AuthErrorCode) { super(code); this.name = 'AuthError'; } }
