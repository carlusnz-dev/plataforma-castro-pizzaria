import type { ModuleRoute } from '../../router/moduleRoutes';
export const tablesRoutes: ModuleRoute[] = [
  { path: '/mesas', label: 'Mesas', roles: ['WAITER', 'CASHIER'], ready: false, component: () => null },
  { path: '/mesas/configuracao', label: 'Configuração de mesas', roles: ['OWNER', 'ADMIN'], ready: false, component: () => null },
];
