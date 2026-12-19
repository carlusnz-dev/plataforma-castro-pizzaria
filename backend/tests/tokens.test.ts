import { expect, it } from 'vitest';
import { generateRefreshToken, hashRefreshToken, signCsrfToken, verifyCsrfToken } from '../src/infrastructure/iam/tokens.js';
it('gera verificadores distintos e vincula CSRF à sessão', () => { const token = generateRefreshToken(); expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/); expect(hashRefreshToken(token)).toHaveLength(64); const csrf = signCsrfToken('session-a', 'synthetic-csrf-key'); expect(verifyCsrfToken(csrf, 'session-a', 'synthetic-csrf-key')).toBe(true); expect(verifyCsrfToken(csrf, 'session-b', 'synthetic-csrf-key')).toBe(false); });
