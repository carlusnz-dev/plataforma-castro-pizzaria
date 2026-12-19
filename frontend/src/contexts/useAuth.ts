import { createContext, useContext } from 'react';
import type {
  AuthPrincipalDto,
  ChangePasswordRequest,
  LoginRequest,
} from '@castro-pizzaria/contracts';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  status: AuthStatus;
  principal: AuthPrincipalDto | null;
  notice: string | null;
}

export interface AuthContextValue extends AuthState {
  signIn: (input: LoginRequest) => Promise<AuthPrincipalDto>;
  signOut: () => Promise<void>;
  updatePassword: (input: ChangePasswordRequest) => Promise<void>;
  clearNotice: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return context;
}
