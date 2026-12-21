import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { AuthStatus } from '../contexts/useAuth';
import type { MembershipRole } from '@castro-pizzaria/contracts';
import { canAccessRoute } from './moduleRoutes';
import { menuRoutes } from '../features/menu/routes';
import { tablesRoutes } from '../features/tables/routes';

export const moduleRoutes = [...menuRoutes, ...tablesRoutes];

export type AppRoute = string;

const routeListeners = new Set<() => void>();

function normalizePathname(rawPathname: string): string {
  if (!rawPathname || rawPathname === '/') {
    return '/';
  }
  const trimmed = rawPathname.replace(/\/+$/, '');
  return trimmed || '/';
}

function getPathnameSnapshot(): string {
  if (typeof window === 'undefined') {
    return '/';
  }
  return normalizePathname(window.location.pathname);
}

function subscribePathname(listener: () => void): () => void {
  routeListeners.add(listener);
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', listener);
  }
  return () => {
    routeListeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', listener);
    }
  };
}

function emitRouteChange(): void {
  for (const listener of routeListeners) {
    listener();
  }
}

function updateBrowserPath(path: AppRoute, replace: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  const current = normalizePathname(window.location.pathname);
  if (current === path) {
    return;
  }
  if (replace) {
    window.history.replaceState(null, '', path);
  } else {
    window.history.pushState(null, '', path);
  }
  emitRouteChange();
}

function resolveRoute(pathname: string, authStatus: AuthStatus, roles: readonly MembershipRole[]): AppRoute {
  if (authStatus === 'unauthenticated') {
    return '/login';
  }
  if (authStatus === 'authenticated') {
    const module = moduleRoutes.find(item => item.path === pathname);
    if (module) return canAccessRoute(module, roles) && !module.ready ? '/' : pathname;
    if (pathname === '/alterar-senha') {
      return '/alterar-senha';
    }
    return '/';
  }
  if (pathname === '/login' || pathname === '/alterar-senha') {
    return pathname;
  }
  return '/';
}

export function usePathname(): string {
  return useSyncExternalStore(subscribePathname, getPathnameSnapshot, () => '/');
}

export function useAppRoute(authStatus: AuthStatus, roles: readonly MembershipRole[]): {
  route: AppRoute;
  navigate: (path: AppRoute, options?: { replace?: boolean }) => void;
} {
  const pathname = usePathname();
  const route = resolveRoute(pathname, authStatus, roles);

  useEffect(() => {
    if (authStatus === 'loading') {
      return;
    }
    if (pathname !== route) {
      updateBrowserPath(route, true);
    }
  }, [authStatus, pathname, route]);

  const navigate = useCallback((path: AppRoute, options?: { replace?: boolean }) => {
    updateBrowserPath(path, options?.replace ?? false);
  }, []);

  return { route, navigate };
}
