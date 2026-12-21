import type { ModuleRoute } from '../../router/moduleRoutes';
export const menuRoutes: ModuleRoute[] = [
  { path: '/cardapio', label: 'Cardápio', roles: ['OWNER', 'ADMIN'], ready: false, component: () => null },
];
export function getPublicMenuSlug(pathname: string): string | null | undefined {
  const match = /^\/c\/([^/]+)$/.exec(pathname);
  if (!match) return undefined;
  try { return decodeURIComponent(match[1]!); } catch { return null; }
}
