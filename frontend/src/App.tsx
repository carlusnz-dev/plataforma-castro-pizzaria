import { useEffect, useState } from 'react';

type ConnectionState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'ok' }
  | { kind: 'error'; message: string };

export function App() {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [connection, setConnection] = useState<ConnectionState>({ kind: 'idle' });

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
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        setConnection({ kind: 'error', message: `Serviço indisponível (HTTP ${response.status}).` });
        return;
      }

      const payload: unknown = await response.json();
      if (
        payload &&
        typeof payload === 'object' &&
        'data' in payload &&
        payload.data &&
        typeof payload.data === 'object' &&
        'status' in payload.data &&
        payload.data.status === 'ok'
      ) {
        setConnection({ kind: 'ok' });
        return;
      }

      setConnection({ kind: 'error', message: 'Resposta inválida do servidor.' });
    } catch {
      setConnection({ kind: 'error', message: 'Sem conexão com o servidor.' });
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

      <main className="main">
        {!online && (
          <p className="offline-banner" role="alert">
            Você está offline. Reconecte-se para acessar os dados do servidor.
          </p>
        )}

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
      </main>
    </div>
  );
}
