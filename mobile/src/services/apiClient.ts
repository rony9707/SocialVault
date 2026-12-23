import { ENV } from '../config/env';
import { logApiError, logApiRequest, logApiResponse } from '../utils/logger';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type RequestOptions = {
  method?: 'GET' | 'POST';
  token?: string;
  timeoutMs?: number;
};

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? ENV.REQUEST_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const method = options.method ?? 'GET';
  const url = `${ENV.API_URL}${path}`;
  const startedAt = Date.now();

  logApiRequest({
    method,
    url,
    hasToken: Boolean(options.token),
    timeoutMs,
  });

  try {
    const response = await fetch(url, {
      method,
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: method === 'POST' ? '{}' : undefined,
      signal: controller.signal,
    });

    let body: { message?: string } | null = null;
    try {
      body = (await response.json()) as { message?: string };
    } catch {
      body = null;
    }

    const durationMs = Date.now() - startedAt;

    if (!response.ok) {
      const message = body?.message || `Request failed (${response.status})`;
      logApiError({
        method,
        url,
        durationMs,
        reason: 'http',
        status: response.status,
        message,
      });
      throw new ApiError(message, response.status);
    }

    logApiResponse({
      method,
      url,
      status: response.status,
      durationMs,
    });

    return body as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const durationMs = Date.now() - startedAt;
    if ((error as Error).name === 'AbortError') {
      logApiError({
        method,
        url,
        durationMs,
        reason: 'timeout',
        message: 'The server took too long to respond.',
      });
      throw new Error('The server took too long to respond.');
    }
    const baseMessage =
      'Cannot reach the server. Check your connection and API URL.';
    logApiError({
      method,
      url,
      durationMs,
      reason: 'network',
      message: error instanceof Error ? error.message : String(error),
    });
    throw new Error(ENV.IS_DEV ? `${baseMessage} (${ENV.API_URL})` : baseMessage);
  } finally {
    clearTimeout(timer);
  }
}
