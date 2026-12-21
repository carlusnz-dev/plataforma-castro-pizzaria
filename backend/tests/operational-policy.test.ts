import { describe, expect, it } from 'vitest';
import type { MembershipRole } from '@castro-pizzaria/contracts';
import { canPerformOperation, type Operation } from '../src/dominio/operational/policy.js';
describe('política operacional', () => {
  const matrix: Record<Operation, MembershipRole[]> = { manageMenu: ['OWNER', 'ADMIN'], configureTables: ['OWNER', 'ADMIN'], viewTableMap: ['WAITER', 'CASHIER'], openTable: ['WAITER'], closeTab: ['CASHIER'] };
  for (const [operation, allowed] of Object.entries(matrix) as [Operation, MembershipRole[]][]) {
    for (const role of ['OWNER', 'ADMIN', 'WAITER', 'CASHIER', 'KITCHEN'] as MembershipRole[]) it(`${operation}: ${role}`, () => expect(canPerformOperation([role], operation)).toBe(allowed.includes(role)));
    it(`${operation}: união e lista vazia`, () => { expect(canPerformOperation([], operation)).toBe(false); expect(canPerformOperation(['KITCHEN', ...allowed], operation)).toBe(true); });
  }
});
