import type { ComponentType } from 'react';
import type { MembershipRole } from '@castro-pizzaria/contracts';

export interface ModulePageProps {
  online: boolean;
  navigate: (path: string) => void;
}

export interface ModuleRoute {
  path: string;
  label: string;
  roles: readonly MembershipRole[];
  ready: boolean;
  component: ComponentType<ModulePageProps>;
}

export function canAccessRoute(route: ModuleRoute, roles: readonly MembershipRole[]): boolean {
  return route.roles.some(role => roles.includes(role));
}

export function visibleNavigation(routes: readonly ModuleRoute[], roles: readonly MembershipRole[]): ModuleRoute[] {
  return routes.filter(route => route.ready && canAccessRoute(route, roles));
}
