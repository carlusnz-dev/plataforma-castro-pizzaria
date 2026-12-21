import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  AuthPrincipalDto,
  ChangePasswordRequest,
  LoginRequest,
} from '@castro-pizzaria/contracts';
import {
  ApiRequestError,
  changePassword,
  clearInMemorySession,
  login,
  logout,
  refreshSession,
  subscribeAuthBroadcast,
} from '../services/authApi';
import { AuthContext, type AuthContextValue, type AuthState } from './useAuth';

export type { AuthContextValue, AuthState, AuthStatus } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: 'loading',
    principal: null,
    notice: null,
  });

  useEffect(() => {
    let active = true;

    void refreshSession()
      .then((session) => {
        if (!active) return;
        setState({
          status: 'authenticated',
          principal: session.principal,
          notice: null,
        });
      })
      .catch(() => {
        if (!active) return;
        clearInMemorySession();
        setState({
          status: 'unauthenticated',
          principal: null,
          notice: null,
        });
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = subscribeAuthBroadcast((event) => {
      if (!active) return;

      if (event === 'logout') {
        clearInMemorySession();
        setState((previous) => ({
          status: 'unauthenticated',
          principal: null,
          notice:
            previous.status === 'authenticated'
              ? 'Sua sessão foi encerrada. Faça login novamente.'
              : previous.notice,
        }));
        return;
      }

      void refreshSession()
        .then((session) => {
          if (!active) return;
          setState({
            status: 'authenticated',
            principal: session.principal,
            notice: null,
          });
        })
        .catch(() => {
          if (!active) return;
          clearInMemorySession();
          setState({
            status: 'unauthenticated',
            principal: null,
            notice: null,
          });
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (input: LoginRequest): Promise<AuthPrincipalDto> => {
    const session = await login(input);
    setState({
      status: 'authenticated',
      principal: session.principal,
      notice: null,
    });
    return session.principal;
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    try {
      await logout();
      setState({
        status: 'unauthenticated',
        principal: null,
        notice: null,
      });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        clearInMemorySession();
        setState({
          status: 'unauthenticated',
          principal: null,
          notice: null,
        });
        return;
      }
      throw error;
    }
  }, []);

  const updatePassword = useCallback(async (input: ChangePasswordRequest): Promise<void> => {
    await changePassword(input);
    setState({
      status: 'unauthenticated',
      principal: null,
      notice: 'Senha alterada com sucesso. Faça login novamente.',
    });
  }, []);

  const clearNotice = useCallback(() => {
    setState((previous) => (previous.notice === null ? previous : { ...previous, notice: null }));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      signIn,
      signOut,
      updatePassword,
      clearNotice,
    }),
    [state, signIn, signOut, updatePassword, clearNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
