import type { MembershipRole } from '@castro-pizzaria/contracts';

export const ROLE_LABELS: Record<MembershipRole, string> = {
  OWNER: 'Proprietário',
  ADMIN: 'Administrador',
  WAITER: 'Garçom',
  CASHIER: 'Caixa',
  KITCHEN: 'Cozinha',
};

export function getRoleLabel(role: MembershipRole): string {
  return ROLE_LABELS[role];
}
