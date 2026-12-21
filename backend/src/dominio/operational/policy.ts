import type { MembershipRole } from '@castro-pizzaria/contracts';
export type Operation = 'manageMenu' | 'configureTables' | 'viewTableMap' | 'openTable' | 'closeTab';
const allowed: Record<Operation, MembershipRole[]> = {
  manageMenu: ['OWNER', 'ADMIN'],
  configureTables: ['OWNER', 'ADMIN'],
  viewTableMap: ['WAITER', 'CASHIER'],
  openTable: ['WAITER'],
  closeTab: ['CASHIER'],
};
export function canPerformOperation(roles: readonly MembershipRole[], operation: Operation): boolean {
  return roles.some(role => allowed[operation].includes(role));
}
