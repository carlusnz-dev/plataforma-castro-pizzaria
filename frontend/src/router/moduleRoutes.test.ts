import { describe, expect, it } from 'vitest';
import { visibleNavigation, type ModuleRoute } from './moduleRoutes';
const routes: ModuleRoute[] = [
  { path: '/admin', label: 'Admin', roles: ['OWNER', 'ADMIN'], ready: true, component: () => null },
  { path: '/atendimento', label: 'Atendimento', roles: ['WAITER', 'CASHIER'], ready: true, component: () => null },
  { path: '/futura', label: 'Futura', roles: ['OWNER'], ready: false, component: () => null },
];
describe('filtro da navegação', () => {
  it('inclui somente módulos prontos autorizados pela união de papéis', () => {
    expect(visibleNavigation(routes, ['OWNER']).map(route => route.path)).toEqual(['/admin']);
    expect(visibleNavigation(routes, ['KITCHEN'])).toEqual([]);
    expect(visibleNavigation(routes, ['WAITER', 'ADMIN']).map(route => route.path)).toEqual(['/admin', '/atendimento']);
    expect(visibleNavigation(routes, [])).toEqual([]);
  });
});
