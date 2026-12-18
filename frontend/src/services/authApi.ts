import {
  ApiErrorResponseSchema,
  AuthMeResponseSchema,
  AuthTokenResponseSchema,
  ChangePasswordRequestSchema,
  EmptySuccessResponseSchema,
  LoginRequestSchema,
  type AuthPrincipalDto,
  type ChangePasswordRequest,
  type LoginRequest,
} from '@castro-pizzaria/contracts';

const AUTH_BROADCAST_CHANNEL = 'castro-auth';
const AUTH_REFRESH_LOCK_NAME = 'castro-auth-refresh';
const ACCESS_TOKEN_EXPIRY_SKEW_MS = 30_000;

export type AuthBroadcastEvent = 'logout' | 'session-updated';

export interface AuthSessionData {
  accessToken: string;
  accessTokenExpiresAt: string;
  principal: AuthPrincipalDto;
}

export class ApiRequestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

interface NavigatorWithLocks {
  locks?: {
    request: <T>(name: string, callback: () => Promise<T>) => Promise<T>;
  };
}

/**
 * Estado da sessão mantido exclusivamente em memória.
 * Nunca persista access tokens, refresh tokens ou senhas em storage do navegador.
 */
let accessTokenInMemory: string | null = null;
let accessTokenExpiresAtMs: number | null = null;
let refreshInFlight: Promise<AuthSessionData> | null = null;

let broadcastChannel: BroadcastChannel | null = null;
const localListeners = new Set<(event: AuthBroadcastEvent) => void>();

function ensureBroadcastChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel !== 'function') {
    return null;
  }
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
  }
  return broadcastChannel;
}

function broadcastAuthEvent(
  event: AuthBroadcastEvent,
  options: { notifyLocal?: boolean } = {},
): void {
  if (typeof BroadcastChannel === 'function') {
    if (broadcastChannel) {
      broadcastChannel.postMessage(event);
    } else {
      const transientChannel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
      transientChannel.postMessage(event);
      transientChannel.close();
    }
  }

  if (options.notifyLocal) {
    for (const listener of localListeners) {
      listener(event);
    }
  }
}

export function subscribeAuthBroadcast(
  listener: (event: AuthBroadcastEvent) => void,
): () => void {
  localListeners.add(listener);
  const channel = ensureBroadcastChannel();

  const onMessage = (messageEvent: MessageEvent<unknown>) => {
    if (messageEvent.data === 'logout' || messageEvent.data === 'session-updated') {
      listener(messageEvent.data);
    }
  };

  channel?.addEventListener('message', onMessage);

  return () => {
    localListeners.delete(listener);
    channel?.removeEventListener('message', onMessage);
    if (localListeners.size === 0 && broadcastChannel) {
      broadcastChannel.close();
      broadcastChannel = null;
    }
  };
}

function setInMemoryToken(accessToken: string, accessTokenExpiresAt: string): void {
  accessTokenInMemory = accessToken;
  const parsedTimestamp = Date.parse(accessTokenExpiresAt);
  accessTokenExpiresAtMs = Number.isNaN(parsedTimestamp) ? null : parsedTimestamp;
}

export function clearInMemorySession(): void {
  accessTokenInMemory = null;
  accessTokenExpiresAtMs = null;
}

export function getInMemoryAccessToken(): string | null {
  return accessTokenInMemory;
}

export function setInMemorySessionForTests(
  accessToken: string,
  accessTokenExpiresAt: string,
): void {
  setInMemoryToken(accessToken, accessTokenExpiresAt);
}

function isAccessTokenExpiringSoon(): boolean {
  if (!accessTokenInMemory || accessTokenExpiresAtMs === null) {
    return true;
  }
  return Date.now() + ACCESS_TOKEN_EXPIRY_SKEW_MS >= accessTokenExpiresAtMs;
}

export function readCsrfToken(): string {
  if (typeof document === 'undefined' || !document.cookie) {
    return '';
  }

  const cookies = document.cookie.split(';').map((entry) => entry.trim());
  const hostCookie = cookies.find((entry) => entry.startsWith('__Host-CastroCsrf='));
  const devCookie = cookies.find((entry) => entry.startsWith('castro_csrf='));

  const rawValue = hostCookie
    ? hostCookie.slice('__Host-CastroCsrf='.length)
    : devCookie
      ? devCookie.slice('castro_csrf='.length)
      : '';

  if (!rawValue) {
    return '';
  }

  try {
    return decodeURIComponent(rawValue);
  } catch {
    return rawValue;
  }
}

async function parseApiError(response: Response): Promise<ApiRequestError> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return new ApiRequestError(
      'INVALID_RESPONSE',
      'Resposta inválida do servidor.',
      response.status,
    );
  }

  const parsed = ApiErrorResponseSchema.safeParse(payload);
  if (!parsed.success) {
    return new ApiRequestError(
      'INVALID_RESPONSE',
      'Resposta inválida do servidor.',
      response.status,
    );
  }

  return new ApiRequestError(parsed.data.error.code, parsed.data.error.message, response.status);
}

async function executeRefreshRequest(): Promise<AuthSessionData> {
  const headers = new Headers({ Accept: 'application/json' });
  const csrfToken = readCsrfToken();
  if (csrfToken) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  const response = await fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers,
  });

  if (!response.ok) {
    clearInMemorySession();
    throw await parseApiError(response);
  }

  const payload: unknown = await response.json();
  const parsed = AuthTokenResponseSchema.parse(payload);
  setInMemoryToken(parsed.data.accessToken, parsed.data.accessTokenExpiresAt);
  return parsed.data;
}

export async function refreshSession(): Promise<AuthSessionData> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  const lockManager =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & NavigatorWithLocks).locks
      : undefined;

  const pending = (async () => {
    if (lockManager && typeof lockManager.request === 'function') {
      return lockManager.request(AUTH_REFRESH_LOCK_NAME, () => executeRefreshRequest());
    }
    return executeRefreshRequest();
  })().finally(() => {
    refreshInFlight = null;
  });

  refreshInFlight = pending;
  return pending;
}

function buildAuthorizedHeaders(init: RequestInit, token: string): Headers {
  const headers = new Headers(init.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (
    init.body != null &&
    !headers.has('Content-Type') &&
    !(typeof FormData !== 'undefined' && init.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Authorization', `Bearer ${token}`);
  return headers;
}

export async function authorizedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  if (!accessTokenInMemory || isAccessTokenExpiringSoon()) {
    await refreshSession();
  }

  const tokenUsed = accessTokenInMemory;
  if (!tokenUsed) {
    throw new ApiRequestError('UNAUTHENTICATED', 'Sessão não autenticada.', 401);
  }

  const firstResponse = await fetch(input, {
    ...init,
    headers: buildAuthorizedHeaders(init, tokenUsed),
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (firstResponse.status !== 401) {
    return firstResponse;
  }

  let nextToken: string;
  if (accessTokenInMemory && accessTokenInMemory !== tokenUsed && !isAccessTokenExpiringSoon()) {
    nextToken = accessTokenInMemory;
  } else {
    try {
      const refreshed = await refreshSession();
      nextToken = refreshed.accessToken;
    } catch {
      broadcastAuthEvent('logout', { notifyLocal: true });
      return firstResponse;
    }
  }

  return fetch(input, {
    ...init,
    headers: buildAuthorizedHeaders(init, nextToken),
    credentials: 'same-origin',
    cache: 'no-store',
  });
}

export async function login(input: LoginRequest): Promise<AuthSessionData> {
  const validated = LoginRequestSchema.parse(input);

  const response = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Castro-Request': '1',
    },
    body: JSON.stringify(validated),
  });

  if (!response.ok) {
    throw await parseApiError(response);
  }

  const payload: unknown = await response.json();
  const parsed = AuthTokenResponseSchema.parse(payload);
  setInMemoryToken(parsed.data.accessToken, parsed.data.accessTokenExpiresAt);
  broadcastAuthEvent('session-updated');
  return parsed.data;
}

export async function fetchMe(): Promise<AuthPrincipalDto> {
  const response = await authorizedFetch('/api/auth/me', { method: 'GET' });
  if (!response.ok) {
    throw await parseApiError(response);
  }

  const payload: unknown = await response.json();
  const parsed = AuthMeResponseSchema.parse(payload);
  return parsed.data.principal;
}

export async function logout(): Promise<void> {
  const headers = new Headers({ Accept: 'application/json' });
  const csrfToken = readCsrfToken();
  if (csrfToken) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers,
  });

  if (!response.ok) {
    const error = await parseApiError(response);
    if (response.status === 401) {
      clearInMemorySession();
      broadcastAuthEvent('logout');
    }
    throw error;
  }

  const payload: unknown = await response.json();
  EmptySuccessResponseSchema.parse(payload);
  clearInMemorySession();
  broadcastAuthEvent('logout');
}

export async function changePassword(input: ChangePasswordRequest): Promise<void> {
  const validated = ChangePasswordRequestSchema.parse(input);

  const response = await authorizedFetch('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(validated),
  });

  if (!response.ok) {
    throw await parseApiError(response);
  }

  const payload: unknown = await response.json();
  EmptySuccessResponseSchema.parse(payload);
  clearInMemorySession();
  broadcastAuthEvent('logout');
}
