import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AuthPrincipalDto } from '@castro-pizzaria/contracts';
import { App } from '../../App';
import { clearInMemorySession, getInMemoryAccessToken } from '../../services/authApi';
import type { ModuleRoute } from '../../router/moduleRoutes';

// Rotas sintéticas: estes testes não dependem de quais módulos reais estão prontos.
vi.mock(import('../menu/routes'), async (importOriginal) => ({
  ...(await importOriginal()),
  menuRoutes: [
    { path: '/modulo-em-preparo', label: 'Em preparo', roles: ['OWNER'], ready: false, component: () => <p>Módulo em preparo</p> },
  ] satisfies ModuleRoute[],
}));
vi.mock(import('../tables/routes'), async (importOriginal) => ({
  ...(await importOriginal()),
  tablesRoutes: [
    { path: '/modulo-restrito', label: 'Restrito', roles: ['WAITER'], ready: false, component: () => <p>Módulo restrito</p> },
  ] satisfies ModuleRoute[],
}));

const SAMPLE_PRINCIPAL: AuthPrincipalDto = {
  user: {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Carlos Pereira',
    username: 'carlos',
    email: 'carlos@castropizzaria.test',
  },
  establishment: {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Castro Pizzaria Centro',
    slug: 'castro-centro',
  },
  roles: ['OWNER'],
  sessionId: '33333333-3333-4333-8333-333333333333',
  sessionExpiresAt: '2026-12-31T23:59:59.000Z',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function futureIsoDate(minutes = 15): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

function clearAllCookies(): void {
  document.cookie = '__Host-CastroCsrf=; Max-Age=0; Secure; Path=/';
  document.cookie = 'castro_csrf=; Max-Age=0; Path=/';
}

describe('Fluxos de autenticação e proteção de rotas', () => {
  beforeEach(() => {
    clearInMemorySession();
    clearAllCookies();
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    clearInMemorySession();
    clearAllCookies();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('abre cardápio público sem consultar sessão ou redirecionar', async () => {
    window.history.replaceState(null, '', '/c/loja');
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => { void input; return jsonResponse({ error: { code: 'NOT_FOUND', message: 'Indisponível' } }, 404); });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await waitFor(() => expect(window.location.pathname).toBe('/c/loja'));
    for (const [input] of fetchMock.mock.calls) {
      const url = input instanceof Request ? input.url : String(input);
      expect(new URL(url, window.location.origin).pathname.startsWith('/api/auth/')).toBe(false);
    }
  });

  it('redireciona rota operacional sem sessão ao login', async () => {
    window.history.replaceState(null, '', '/modulo-restrito');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: { code: 'UNAUTHENTICATED', message: 'Sessão ausente.' } }, 401)));
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
  });

  it('exibe todos os papéis de um usuário com funções acumuladas', async () => {
    const principal: AuthPrincipalDto = { ...SAMPLE_PRINCIPAL, roles: ['WAITER', 'CASHIER'] };
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/auth/refresh') return jsonResponse({ data: { accessToken: crypto.randomUUID(), accessTokenExpiresAt: futureIsoDate(), principal } });
      throw new Error('Rota inesperada');
    }));
    render(<App />);
    expect(await screen.findAllByText('Garçom, Caixa')).toHaveLength(2);
  });

  it('volta ao início quando o módulo autorizado ainda não está pronto', async () => {
    window.history.replaceState(null, '', '/modulo-em-preparo');
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/auth/refresh') return jsonResponse({ data: { accessToken: crypto.randomUUID(), accessTokenExpiresAt: futureIsoDate(), principal: SAMPLE_PRINCIPAL } });
      throw new Error('Rota inesperada');
    }));
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Sessão autenticada' })).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(screen.queryByText('Módulo em preparo')).not.toBeInTheDocument();
  });

  it('nega módulo interno quando os papéis não autorizam', async () => {
    window.history.replaceState(null, '', '/modulo-restrito');
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/auth/refresh') return jsonResponse({ data: { accessToken: crypto.randomUUID(), accessTokenExpiresAt: futureIsoDate(), principal: SAMPLE_PRINCIPAL } });
      throw new Error('Rota inesperada');
    }));
    render(<App />);
    expect(await screen.findByText('Acesso negado.')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/modulo-restrito');
    expect(screen.queryByText('Módulo restrito')).not.toBeInTheDocument();
  });

  it('redireciona acesso a / e /alterar-senha sem sessão para /login', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === '/api/auth/refresh') {
          return jsonResponse(
            { error: { code: 'UNAUTHENTICATED', message: 'Sessão ausente.' } },
            401,
          );
        }
        throw new Error(`Rota inesperada: ${String(input)}`);
      }),
    );

    const { unmount } = render(<App />);

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    unmount();
    window.history.replaceState(null, '', '/alterar-senha');

    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
    });
  });

  it('realiza login com sucesso, exibe usuário, estabelecimento e perfil, sem gravar em localStorage ou sessionStorage', async () => {
    const user = userEvent.setup();

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === '/api/auth/refresh') {
          return jsonResponse(
            { error: { code: 'UNAUTHENTICATED', message: 'Sessão ausente.' } },
            401,
          );
        }
        if (url === '/api/auth/login') {
          const headers = new Headers(init?.headers);
          expect(headers.get('X-Castro-Request')).toBe('1');
          expect(init?.credentials).toBe('same-origin');
          expect(init?.cache).toBe('no-store');
          return jsonResponse({
            data: {
              accessToken: 'token-login-ok',
              accessTokenExpiresAt: futureIsoDate(),
              principal: SAMPLE_PRINCIPAL,
            },
          });
        }
        throw new Error(`Rota inesperada: ${url}`);
      }),
    );

    render(<App />);

    await screen.findByRole('heading', { name: 'Entrar' });
    await user.type(screen.getByLabelText('Usuário ou e-mail'), 'carlos');
    await user.type(screen.getByLabelText('Senha'), 'senha-operacional-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('heading', { name: 'Sessão autenticada' })).toBeInTheDocument();
    expect(screen.getByText('Carlos Pereira')).toBeInTheDocument();
    expect(screen.getByText('@carlos')).toBeInTheDocument();
    expect(screen.getByText('carlos@castropizzaria.test')).toBeInTheDocument();
    expect(screen.getByText(/Castro Pizzaria Centro/)).toBeInTheDocument();
    expect(screen.getByText(/castro-centro/)).toBeInTheDocument();
    expect(screen.getAllByText('Proprietário').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: 'Conexão com o servidor' })).toBeInTheDocument();

    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
    });

    expect(getInMemoryAccessToken()).toBe('token-login-ok');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('revela o campo de estabelecimento ao receber ESTABLISHMENT_REQUIRED e conclui na segunda tentativa', async () => {
    const user = userEvent.setup();
    const loginPayloads: Array<Record<string, unknown>> = [];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === '/api/auth/refresh') {
          return jsonResponse(
            { error: { code: 'UNAUTHENTICATED', message: 'Sessão ausente.' } },
            401,
          );
        }
        if (url === '/api/auth/login') {
          const parsedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
          loginPayloads.push(parsedBody);
          if (!parsedBody.establishmentSlug) {
            return jsonResponse(
              {
                error: {
                  code: 'ESTABLISHMENT_REQUIRED',
                  message: 'Mais de um estabelecimento ativo.',
                },
              },
              409,
            );
          }
          return jsonResponse({
            data: {
              accessToken: 'token-multi-tenant',
              accessTokenExpiresAt: futureIsoDate(),
              principal: SAMPLE_PRINCIPAL,
            },
          });
        }
        throw new Error(`Rota inesperada: ${url}`);
      }),
    );

    render(<App />);

    await screen.findByRole('heading', { name: 'Entrar' });
    expect(screen.queryByLabelText('Estabelecimento (slug)')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Usuário ou e-mail'), 'carlos@castropizzaria.test');
    await user.type(screen.getByLabelText('Senha'), 'senha-operacional-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/mais de um estabelecimento/i);

    const slugInput = await screen.findByLabelText('Estabelecimento (slug)');
    expect(slugInput).toHaveFocus();

    await user.type(slugInput, 'castro-centro');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('heading', { name: 'Sessão autenticada' })).toBeInTheDocument();
    expect(loginPayloads).toEqual([
      {
        identifier: 'carlos@castropizzaria.test',
        password: 'senha-operacional-123',
      },
      {
        identifier: 'carlos@castropizzaria.test',
        password: 'senha-operacional-123',
        establishmentSlug: 'castro-centro',
      },
    ]);
  });

  it('valida confirmação na troca de senha, envia Authorization Bearer e redireciona para /login com aviso', async () => {
    const user = userEvent.setup();
    let changePasswordAuthHeader: string | null = null;
    let changePasswordBody: Record<string, unknown> | null = null;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === '/api/auth/refresh') {
          return jsonResponse({
            data: {
              accessToken: 'token-sessao-ativa',
              accessTokenExpiresAt: futureIsoDate(),
              principal: SAMPLE_PRINCIPAL,
            },
          });
        }
        if (url === '/api/auth/change-password') {
          changePasswordAuthHeader = new Headers(init?.headers).get('Authorization');
          changePasswordBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
          return jsonResponse({ data: {} });
        }
        throw new Error(`Rota inesperada: ${url}`);
      }),
    );

    render(<App />);

    await screen.findByRole('heading', { name: 'Sessão autenticada' });
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }));

    expect(await screen.findByRole('heading', { name: 'Alterar senha' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/alterar-senha');

    await user.type(screen.getByLabelText('Senha atual'), 'senha-atual-antiga');
    await user.type(screen.getByLabelText('Nova senha'), 'nova-senha-super-segura');
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'outra-senha-diferente');
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A confirmação da nova senha não coincide.',
    );
    expect(changePasswordBody).toBeNull();

    const confirmInput = screen.getByLabelText('Confirmar nova senha');
    await user.clear(confirmInput);
    await user.type(confirmInput, 'nova-senha-super-segura');
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }));

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
    });
    expect(
      screen.getByText('Senha alterada com sucesso. Faça login novamente.'),
    ).toBeInTheDocument();

    expect(changePasswordAuthHeader).toBe('Bearer token-sessao-ativa');
    expect(changePasswordBody).toEqual({
      currentPassword: 'senha-atual-antiga',
      newPassword: 'nova-senha-super-segura',
    });
    expect(getInMemoryAccessToken()).toBeNull();
  });

  it('executa logout com X-CSRF-Token, limpa memória e redireciona para /login', async () => {
    const user = userEvent.setup();
    document.cookie = '__Host-CastroCsrf=csrf-para-logout; Secure; Path=/';

    let logoutCsrfHeader: string | null = null;
    let logoutMethod: string | undefined;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === '/api/auth/refresh') {
          return jsonResponse({
            data: {
              accessToken: 'token-antes-logout',
              accessTokenExpiresAt: futureIsoDate(),
              principal: SAMPLE_PRINCIPAL,
            },
          });
        }
        if (url === '/api/auth/logout') {
          logoutMethod = init?.method;
          logoutCsrfHeader = new Headers(init?.headers).get('X-CSRF-Token');
          expect(init?.credentials).toBe('same-origin');
          expect(init?.cache).toBe('no-store');
          return jsonResponse({ data: {} });
        }
        throw new Error(`Rota inesperada: ${url}`);
      }),
    );

    render(<App />);

    await screen.findByRole('heading', { name: 'Sessão autenticada' });
    expect(getInMemoryAccessToken()).toBe('token-antes-logout');

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
    });

    expect(logoutMethod).toBe('POST');
    expect(logoutCsrfHeader).toBe('csrf-para-logout');
    expect(getInMemoryAccessToken()).toBeNull();
  });

  it('redireciona usuário autenticado em /login ou rota desconhecida para / e verifica /health com same-origin e no-store', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/login');

    let healthInit: RequestInit | undefined;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === '/api/auth/refresh') {
          return jsonResponse({
            data: {
              accessToken: 'token-autenticado',
              accessTokenExpiresAt: futureIsoDate(),
              principal: SAMPLE_PRINCIPAL,
            },
          });
        }
        if (url === '/health') {
          healthInit = init;
          return jsonResponse({ data: { status: 'ok' } });
        }
        throw new Error(`Rota inesperada: ${url}`);
      }),
    );

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Sessão autenticada' })).toBeInTheDocument();
    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
    });

    await user.click(screen.getByRole('button', { name: 'Verificar conexão' }));
    expect(await screen.findByText('Servidor conectado.')).toBeInTheDocument();
    expect(healthInit?.credentials).toBe('same-origin');
    expect(healthInit?.cache).toBe('no-store');
  });

  it('encerra a sessão local ao receber evento logout via BroadcastChannel de outra aba', async () => {
    const channels = new Set<{
      listeners: Set<(event: MessageEvent<unknown>) => void>;
    }>();

    class MockBroadcastChannel {
      readonly name: string;
      readonly listeners = new Set<(event: MessageEvent<unknown>) => void>();

      constructor(name: string) {
        this.name = name;
        channels.add(this);
      }

      addEventListener(type: string, listener: (event: MessageEvent<unknown>) => void): void {
        if (type === 'message') {
          this.listeners.add(listener);
        }
      }

      removeEventListener(type: string, listener: (event: MessageEvent<unknown>) => void): void {
        if (type === 'message') {
          this.listeners.delete(listener);
        }
      }

      postMessage(data: unknown): void {
        for (const peer of channels) {
          if (peer !== this) {
            const event = new MessageEvent('message', { data });
            for (const listener of peer.listeners) {
              listener(event);
            }
          }
        }
      }

      close(): void {
        channels.delete(this);
      }
    }

    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === '/api/auth/refresh') {
          return jsonResponse({
            data: {
              accessToken: 'token-outra-aba',
              accessTokenExpiresAt: futureIsoDate(),
              principal: SAMPLE_PRINCIPAL,
            },
          });
        }
        throw new Error(`Rota inesperada: ${String(input)}`);
      }),
    );

    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Sessão autenticada' })).toBeInTheDocument();

    const otherTabChannel = new MockBroadcastChannel('castro-auth');
    otherTabChannel.postMessage('logout');
    otherTabChannel.close();

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
    });
    expect(getInMemoryAccessToken()).toBeNull();
  });
});
