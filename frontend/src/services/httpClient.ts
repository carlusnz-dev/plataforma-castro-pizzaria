type Session = { accessToken: string };

export function createAuthenticatedFetch({ getToken, isExpiring, refresh, onRefreshFailure, unauthenticated }: { getToken: () => string | null; isExpiring: () => boolean; refresh: () => Promise<Session>; onRefreshFailure: () => void; unauthenticated: () => Error }) {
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

  async function authorizedFetch(
    input: RequestInfo | URL,
    init: RequestInit = {},
  ): Promise<Response> {
    if (!getToken() || isExpiring()) {
      await refresh();
    }

    const tokenUsed = getToken();
    if (!tokenUsed) {
      throw unauthenticated();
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
    if (getToken() && getToken() !== tokenUsed && !isExpiring()) {
      nextToken = getToken()!;
    } else {
      try {
        const refreshed = await refresh();
        nextToken = refreshed.accessToken;
      } catch {
        onRefreshFailure();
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

  return authorizedFetch;
}
