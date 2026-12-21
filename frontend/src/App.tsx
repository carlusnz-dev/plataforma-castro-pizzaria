import { useEffect, useState } from 'react';
import { HealthResponseSchema } from '@castro-pizzaria/contracts';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './contexts/useAuth';
import { ChangePasswordPage } from './features/auth/ChangePasswordPage';
import { LoginPage } from './features/auth/LoginPage';
import { getRoleLabel } from './features/auth/roleLabels';
import { moduleRoutes, useAppRoute, usePathname } from './router/useAppRoute';
import { getPublicMenuSlug } from './features/menu/routes';
import { PublicMenuPage } from './features/menu/PublicMenuPage';
import { canAccessRoute, visibleNavigation } from './router/moduleRoutes';
import { ApiRequestError } from './services/authApi';

type ConnectionState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'ok' }
  | { kind: 'error'; message: string };

function AppShell() {
  const { status, principal, signOut } = useAuth();
  const { route, navigate } = useAppRoute(status, principal?.roles ?? []);

  const moduleRoute = moduleRoutes.find(item => item.path === route);
  const allowedModule = moduleRoute && principal && canAccessRoute(moduleRoute, principal.roles);
  const ModulePage = moduleRoute?.component;
  const navigation = visibleNavigation(moduleRoutes, principal?.roles ?? []);

  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [connection, setConnection] = useState<ConnectionState>({ kind: 'idle' });
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  async function checkConnection(): Promise<void> {
    setConnection({ kind: 'checking' });

    try {
      const response = await fetch('/health', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        setConnection({ kind: 'error', message: `Serviço indisponível (HTTP ${response.status}).` });
        return;
      }

      const payload: unknown = await response.json();
      const parsed = HealthResponseSchema.safeParse(payload);
      if (parsed.success) {
        setConnection({ kind: 'ok' });
        return;
      }

      setConnection({ kind: 'error', message: 'Resposta inválida do servidor.' });
    } catch {
      setConnection({ kind: 'error', message: 'Sem conexão com o servidor.' });
    }
  }

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setSignOutError(`${error.message} Tente sair novamente.`);
      } else {
        setSignOutError('Não foi possível encerrar a sessão. Tente novamente.');
      }
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="shell">
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <img
              className="brand-icon"
              src="/icons/icon-192x192.png"
              alt="Castro Pizzaria"
              width={36}
              height={36}
            />
            <h1>Castro Pizzaria</h1>
          </div>
          <span className={`status-pill ${online ? 'is-online' : 'is-offline'}`} role="status">
            <span className="status-dot" aria-hidden="true" />
            {online ? 'Online' : 'Offline'}
          </span>
        </div>
      </header>

      {status === 'authenticated' && principal && navigation.length > 0 && (
        <nav className="module-nav" aria-label="Módulos">
          <button type="button" aria-current={route === '/' ? 'page' : undefined} onClick={() => navigate('/')}>Início</button>
          {navigation.map(item => (
            <button key={item.path} type="button" aria-current={route === item.path ? 'page' : undefined} onClick={() => navigate(item.path)}>{item.label}</button>
          ))}
        </nav>
      )}
      <main className="main">
        {!online && (
          <p className="offline-banner" role="alert">
            Você está offline. Reconecte-se para acessar os dados do servidor.
          </p>
        )}

        {status === 'loading' && (
          <section className="card loading-card" role="status" aria-busy="true" aria-live="polite">
            <p className="loading-text">Verificando sessão...</p>
          </section>
        )}

        {status === 'unauthenticated' && <LoginPage online={online} />}

        {status === 'authenticated' && principal && moduleRoute && (allowedModule && ModulePage ? <ModulePage online={online} navigate={navigate} /> : <p>Acesso negado.</p>)}

        {status === 'authenticated' && principal && route === '/alterar-senha' && (
          <ChangePasswordPage online={online} onBack={() => navigate('/')} />
        )}

        {status === 'authenticated' && principal && route === '/' && (
          <>
            <section className="card session-card" aria-labelledby="session-title">
              <div className="session-header">
                <div>
                  <h2 id="session-title">Sessão autenticada</h2>
                  <p className="session-user-name">{principal.user.name}</p>
                </div>
                <span className="role-badge">{principal.roles.map(getRoleLabel).join(', ')}</span>
              </div>

              <dl className="session-details">
                <div className="session-detail-item">
                  <dt>Usuário</dt>
                  <dd>@{principal.user.username}</dd>
                </div>
                <div className="session-detail-item">
                  <dt>E-mail</dt>
                  <dd>{principal.user.email}</dd>
                </div>
                <div className="session-detail-item">
                  <dt>Estabelecimento</dt>
                  <dd>
                    {principal.establishment.name}{' '}
                    <span className="session-slug">({principal.establishment.slug})</span>
                  </dd>
                </div>
                <div className="session-detail-item">
                  <dt>Perfil</dt>
                  <dd>{principal.roles.map(getRoleLabel).join(', ')}</dd>
                </div>
              </dl>

              {signOutError && (
                <p className="alert-banner alert-error" role="alert">
                  {signOutError}
                </p>
              )}

              <div className="session-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => navigate('/alterar-senha')}
                  disabled={signingOut}
                >
                  Alterar senha
                </button>
                <button
                  type="button"
                  className="button-primary"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                >
                  {signingOut ? 'Saindo...' : 'Sair'}
                </button>
              </div>
            </section>

            <section className="card" aria-labelledby="connection-title">
              <div className="card-header">
                <h2 id="connection-title">Conexão com o servidor</h2>
                <button
                  type="button"
                  className="button-primary"
                  onClick={() => void checkConnection()}
                  disabled={connection.kind === 'checking'}
                >
                  {connection.kind === 'checking' ? 'Verificando...' : 'Verificar conexão'}
                </button>
              </div>
              <p className="card-status" role="status" aria-live="polite">
                {connection.kind === 'idle' && 'Aguardando verificação.'}
                {connection.kind === 'checking' && 'Verificando servidor...'}
                {connection.kind === 'ok' && 'Servidor conectado.'}
                {connection.kind === 'error' && connection.message}
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export function App() {
  const pathname = usePathname();
  const slug = getPublicMenuSlug(pathname);
  if (slug === null) return <main><p>Cardápio indisponível.</p></main>;
  if (slug !== undefined) return <PublicMenuPage slug={slug} />;
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
