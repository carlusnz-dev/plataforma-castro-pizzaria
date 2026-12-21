import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthPrincipalDto } from '@castro-pizzaria/contracts';
import {
  ApiRequestError,
  authorizedFetch,
  changePassword,
  clearInMemorySession,
  fetchMe,
  getInMemoryAccessToken,
  login,
  logout,
  readCsrfToken,
  refreshSession,
  setInMemorySessionForTests,
} from './authApi';

const SAMPLE_PRINCIPAL: AuthPrincipalDto = {
  user: {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Maria Silva',
    username: 'maria',
    email: 'maria@castro.test',
  },
  establishment: {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Castro Pizzaria Matriz',
    slug: 'castro-matriz',
  },
  roles: ['ADMIN'],
  sessionId: '33333333-3333-4333-8333-333333333333',
  sessionExpiresAt: '2026-12-31T23:59:59.000Z',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clearAllCookies(): void {
  document.cookie = '__Host-CastroCsrf=; Max-Age=0; Secure; Path=/';
  document.cookie = 'castro_csrf=; Max-Age=0; Path=/';
}

describe('authApi', () => {
  beforeEach(() => {
    clearInMemorySession();
    clearAllCookies();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    clearInMemorySession();
    clearAllCookies();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lê o token CSRF de __Host-CastroCsrf e castro_csrf com decodeURIComponent', () => {
    document.cookie = 'castro_csrf=token%20dev%2B1; Path=/';
    expect(readCsrfToken()).toBe('token dev+1');

    document.cookie = '__Host-CastroCsrf=token%2Fhost%3D2; Secure; Path=/';
    expect(readCsrfToken()).toBe('token/host=2');
  });

  it('realiza login enviando X-Castro-Request, credentials same-origin e cache no-store, mantendo token apenas em memória', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: {
          accessToken: 'access-token-initial',
          accessTokenExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
          principal: SAMPLE_PRINCIPAL,
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await login({
      identifier: 'maria@castro.test',
      password: 'senha-teste-segura',
    });

    expect(result.principal).toEqual(SAMPLE_PRINCIPAL);
    expect(getInMemoryAccessToken()).toBe('access-token-initial');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/auth/login');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('same-origin');
    expect(init?.cache).toBe('no-store');
    const headers = new Headers(init?.headers);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Accept')).toBe('application/json');
    expect(headers.get('X-Castro-Request')).toBe('1');
  });

  it('deduplica chamadas simultâneas a authorizedFetch que recebem 401 com uma única chamada a /api/auth/refresh', async () => {
    document.cookie = '__Host-CastroCsrf=csrf-token-refresh; Secure; Path=/';
    const futureExpiry = new Date(Date.now() + 10 * 60_000).toISOString();
    setInMemorySessionForTests('expired-token', futureExpiry);

    let refreshCount = 0;
    const seenAuthorizations = new Map<string, string[]>();

    let resolveRefresh: ((response: Response) => void) | null = null;
    const refreshGate = new Promise<Response>((resolve) => {
      resolveRefresh = resolve;
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);

      expect(init?.credentials).toBe('same-origin');
      expect(init?.cache).toBe('no-store');

      if (url === '/api/auth/refresh') {
        refreshCount += 1;
        expect(init?.method).toBe('POST');
        expect(headers.get('X-CSRF-Token')).toBe('csrf-token-refresh');
        return refreshGate;
      }

      const authHeader = headers.get('Authorization') ?? '';
      const history = seenAuthorizations.get(url) ?? [];
      history.push(authHeader);
      seenAuthorizations.set(url, history);

      if (authHeader === 'Bearer expired-token') {
        return jsonResponse(
          { error: { code: 'TOKEN_EXPIRED', message: 'Token expirado.' } },
          401,
        );
      }

      if (authHeader === 'Bearer refreshed-token') {
        return jsonResponse({ data: { ok: true, path: url } }, 200);
      }

      return jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'Não autorizado.' } },
        401,
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const pendingRequests = Promise.all([
      authorizedFetch('/api/orders'),
      authorizedFetch('/api/tables'),
      authorizedFetch('/api/auth/me'),
    ]);

    await vi.waitFor(() => {
      expect(refreshCount).toBe(1);
    });

    resolveRefresh!(
      jsonResponse({
        data: {
          accessToken: 'refreshed-token',
          accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
          principal: SAMPLE_PRINCIPAL,
        },
      }),
    );

    const responses = await pendingRequests;
    expect(responses.every((res) => res.ok)).toBe(true);
    expect(refreshCount).toBe(1);
    expect(getInMemoryAccessToken()).toBe('refreshed-token');

    for (const path of ['/api/orders', '/api/tables', '/api/auth/me']) {
      expect(seenAuthorizations.get(path)).toEqual([
        'Bearer expired-token',
        'Bearer refreshed-token',
      ]);
    }
  });

  it('usa navigator.locks quando disponível em refreshSession', async () => {
    document.cookie = 'castro_csrf=csrf-lock-test; Path=/';
    const lockRequest = vi.fn(
      async <T,>(_name: string, callback: () => Promise<T>): Promise<T> => callback(),
    );
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: { request: lockRequest },
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          data: {
            accessToken: 'locked-token',
            accessTokenExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
            principal: SAMPLE_PRINCIPAL,
          },
        }),
      ),
    );

    const session = await refreshSession();
    expect(session.accessToken).toBe('locked-token');
    expect(lockRequest).toHaveBeenCalledTimes(1);
    expect(lockRequest).toHaveBeenCalledWith('castro-auth-refresh', expect.any(Function));

    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: undefined,
    });
  });

  it('faz refresh proativo em fetchMe quando não há token em memória', async () => {
    document.cookie = 'castro_csrf=csrf-me; Path=/';
    const calls: string[] = [];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push(url);
        if (url === '/api/auth/refresh') {
          return jsonResponse({
            data: {
              accessToken: 'fresh-token',
              accessTokenExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
              principal: SAMPLE_PRINCIPAL,
            },
          });
        }
        if (url === '/api/auth/me') {
          const headers = new Headers(init?.headers);
          expect(headers.get('Authorization')).toBe('Bearer fresh-token');
          return jsonResponse({ data: { principal: SAMPLE_PRINCIPAL } });
        }
        throw new Error(`URL inesperada: ${url}`);
      }),
    );

    const principal = await fetchMe();
    expect(principal).toEqual(SAMPLE_PRINCIPAL);
    expect(calls).toEqual(['/api/auth/refresh', '/api/auth/me']);
  });

  it('envia X-CSRF-Token no logout e limpa o token em memória', async () => {
    document.cookie = '__Host-CastroCsrf=csrf-logout; Secure; Path=/';
    setInMemorySessionForTests('active-token', new Date(Date.now() + 10 * 60_000).toISOString());

    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ data: {} }));
    vi.stubGlobal('fetch', fetchMock);

    await logout();

    expect(getInMemoryAccessToken()).toBeNull();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/auth/logout');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('same-origin');
    expect(init?.cache).toBe('no-store');
    expect(new Headers(init?.headers).get('X-CSRF-Token')).toBe('csrf-logout');
  });

  it('envia Authorization Bearer em changePassword e limpa a sessão em memória após sucesso', async () => {
    setInMemorySessionForTests('valid-bearer', new Date(Date.now() + 10 * 60_000).toISOString());

    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ data: {} }));
    vi.stubGlobal('fetch', fetchMock);

    await changePassword({
      currentPassword: 'senha-atual-antiga',
      newPassword: 'nova-senha-muito-segura-123',
    });

    expect(getInMemoryAccessToken()).toBeNull();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/auth/change-password');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer valid-bearer');
    expect(JSON.parse(String(init?.body))).toEqual({
      currentPassword: 'senha-atual-antiga',
      newPassword: 'nova-senha-muito-segura-123',
    });
  });

  it('lança ApiRequestError com código e status quando a API retorna erro estruturado', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: 'ESTABLISHMENT_REQUIRED',
              message: 'Informe o estabelecimento.',
            },
          },
          409,
        ),
      ),
    );

    await expect(
      login({ identifier: 'maria', password: 'senha-teste-segura' }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ApiRequestError &&
        error.code === 'ESTABLISHMENT_REQUIRED' &&
        error.status === 409,
    );
  });
});
