import { describe, expect, it } from 'vitest';
import { computeAccessTokenExpiresAt, normalizeEmail, normalizeIdentifier, normalizeSlug, normalizeUsername, sanitizeIpAddress, sanitizeUserAgent, validateNewPassword } from '../src/dominio/iam/policy.js';
describe('políticas IAM', () => {
  it('normaliza e valida identificadores', () => { expect(normalizeUsername(' User.Name ')).toBe('user.name'); expect(normalizeEmail(' TEST@EXAMPLE.COM ')).toBe('test@example.com'); expect(normalizeIdentifier(' User ')).toBe('user'); expect(normalizeSlug(' Loja-Centro ')).toBe('loja-centro'); expect(() => normalizeSlug('bad--slug')).toThrow(); expect(() => normalizeUsername('x')).toThrow(); });
  it('rejeita senhas fracas e iguais', () => { expect(() => validateNewPassword('password1234', 'old')).toThrow(); expect(() => validateNewPassword('senha diferente segura', 'senha diferente segura')).toThrow(); expect(() => validateNewPassword('outra senha suficientemente longa', 'old')).not.toThrow(); });
  it('limita vencimento e dados de auditoria', () => { const now = new Date('2026-01-01T00:00:00Z'); expect(computeAccessTokenExpiresAt(now, new Date(now.getTime() + 5000)).getTime()).toBe(now.getTime() + 5000); expect(sanitizeIpAddress('x'.repeat(100))?.length).toBe(64); expect(sanitizeUserAgent('x'.repeat(300))?.length).toBe(255); });
});
