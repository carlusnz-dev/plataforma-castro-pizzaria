export type DomainErrorCode = 'INVALID_CREDENTIALS' | 'ESTABLISHMENT_REQUIRED' | 'UNAUTHENTICATED' | 'TOKEN_EXPIRED' | 'FORBIDDEN' | 'RATE_LIMITED' | 'VALIDATION_ERROR' | 'NOT_FOUND' | 'MENU_UNAVAILABLE' | 'TABLE_OCCUPIED' | 'TABLE_INACTIVE' | 'TABLE_LABEL_TAKEN' | 'TAB_VERSION_CONFLICT';
export class DomainError extends Error {
  constructor(public readonly code: DomainErrorCode) { super(code); this.name = 'DomainError'; }
}
