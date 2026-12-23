import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';

import { ENV, resolveApiUrl } from '../config/env';
import { ApiError, apiRequest } from '../services/apiClient';
import { logoutFromBackend } from '../services/authService';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  mock.timers.reset();
});

describe('apiRequest', () => {
  it('uses cache: "no-store" and sends Bearer token on GET auth requests', async () => {
    let seenUrl = '';
    let seenInit: RequestInit | undefined;

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      seenUrl = String(input);
      seenInit = init;
      return new Response(JSON.stringify({ authenticated: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const data = await apiRequest<{ authenticated: boolean }>('/auth/login', {
      token: 'tok_123',
    });

    assert.deepEqual(data, { authenticated: true });
    assert.match(seenUrl, /\/auth\/login$/);
    assert.equal(seenInit?.method, 'GET');
    assert.equal(seenInit?.cache, 'no-store');
    assert.deepEqual(seenInit?.headers, {
      Accept: 'application/json',
      Authorization: 'Bearer tok_123',
    });
  });

  it('uses cache: "no-store" and sends JSON body on POST requests', async () => {
    let seenInit: RequestInit | undefined;

    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      seenInit = init;
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    await apiRequest('/auth/logout', { method: 'POST', token: 'tok_456' });

    assert.equal(seenInit?.method, 'POST');
    assert.equal(seenInit?.cache, 'no-store');
    assert.equal(seenInit?.body, '{}');
    assert.deepEqual(seenInit?.headers, {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer tok_456',
    });
  });

  it('throws ApiError with response status and message on non-OK status', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => apiRequest('/auth/profile'),
      (error: unknown) => {
        if (!(error instanceof ApiError)) {
          assert.fail('Expected ApiError');
        }
        assert.equal(error.status, 401);
        assert.equal(error.message, 'Unauthorized');
        return true;
      },
    );
  });

  it('maps AbortError to a friendly timeout message', async () => {
    globalThis.fetch = (async () => {
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    }) as typeof fetch;

    await assert.rejects(
      () => apiRequest('/auth/profile'),
      /took too long to respond/,
    );
  });

  it('aborts after custom timeoutMs when fetch hangs', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });

    globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('aborted');
          err.name = 'AbortError';
          reject(err);
        });
      })) as typeof fetch;

    const promise = apiRequest('/auth/profile', { timeoutMs: 250 });
    let settled = false;
    void promise.then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      },
    );
    mock.timers.tick(249);
    await Promise.resolve();
    assert.equal(settled, false);

    mock.timers.tick(1);
    await assert.rejects(() => promise, /took too long to respond/);
  });

  it('logoutFromBackend uses ENV.LOGOUT_TIMEOUT_MS and cache: "no-store"', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    let seenInit: RequestInit | undefined;
    let seenUrl = '';

    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
      seenUrl = String(input);
      seenInit = init;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    }) as typeof fetch;

    const promise = logoutFromBackend('tok_logout');
    let settled = false;
    void promise.then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      },
    );
    assert.ok(ENV.LOGOUT_TIMEOUT_MS < ENV.REQUEST_TIMEOUT_MS);
    assert.match(seenUrl, /\/auth\/logout$/);
    assert.equal(seenInit?.method, 'POST');
    assert.equal(seenInit?.cache, 'no-store');
    assert.deepEqual(seenInit?.headers, {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer tok_logout',
    });

    mock.timers.tick(ENV.LOGOUT_TIMEOUT_MS - 1);
    await Promise.resolve();
    assert.equal(settled, false);

    mock.timers.tick(1);
    await assert.rejects(() => promise, /took too long to respond/);
  });

  it('omits the resolved API URL on connection errors outside dev builds', async () => {
    globalThis.fetch = (async () => {
      throw new TypeError('Network request failed');
    }) as typeof fetch;

    await assert.rejects(
      () => apiRequest('/auth/config'),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(
          error.message,
          'Cannot reach the server. Check your connection and API URL.',
        );
        return true;
      },
    );
  });
});

describe('resolveApiUrl', () => {
  it('uses the deployed backend URL when unset', () => {
    assert.equal(
      resolveApiUrl({ configuredUrl: '', hostUri: '192.168.0.108:8081', isDev: true }),
      'https://socialvault-x9hv.onrender.com',
    );
    assert.equal(
      resolveApiUrl({ configuredUrl: '', hostUri: '192.168.0.108:8081', isDev: false }),
      'https://socialvault-x9hv.onrender.com',
    );
  });

  it('replaces localhost with the Expo host IP in dev while preserving port and path', () => {
    assert.equal(
      resolveApiUrl({
        configuredUrl: 'http://localhost:4000/api/',
        hostUri: 'exp://192.168.0.108:8081',
        isDev: true,
      }),
      'http://192.168.0.108:4000/api',
    );
  });

  it('keeps explicit non-localhost URLs untouched in dev', () => {
    assert.equal(
      resolveApiUrl({
        configuredUrl: 'https://api.socialvault.example.com/',
        hostUri: '192.168.0.108:8081',
        isDev: true,
      }),
      'https://api.socialvault.example.com',
    );
  });

  it('keeps localhost when Expo hostUri is absent or also localhost', () => {
    assert.equal(
      resolveApiUrl({ configuredUrl: 'http://localhost:4000', hostUri: undefined, isDev: true }),
      'http://localhost:4000',
    );
    assert.equal(
      resolveApiUrl({
        configuredUrl: 'http://localhost:4000',
        hostUri: '127.0.0.1:8081',
        isDev: true,
      }),
      'http://localhost:4000',
    );
  });

  it('never swaps localhost for hostUri outside dev builds', () => {
    assert.equal(
      resolveApiUrl({
        configuredUrl: 'http://localhost:4000',
        hostUri: '192.168.0.108:8081',
        isDev: false,
      }),
      'http://localhost:4000',
    );
  });

  it('formats IPv6 Expo hostUri cleanly when localhost is configured', () => {
    assert.equal(
      resolveApiUrl({
        configuredUrl: 'http://localhost:4000',
        hostUri: '[fd00::1]:8081',
        isDev: true,
      }),
      'http://[fd00::1]:4000',
    );
  });
});
