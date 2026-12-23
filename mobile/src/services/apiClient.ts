import { ENV } from '../config/env';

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

  try {
    const method = options.method ?? 'GET';
    const response = await fetch(`${ENV.API_URL}${path}`, {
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

    if (!response.ok) {
      throw new ApiError(
        body?.message || `Request failed (${response.status})`,
        response.status,
      );
    }

    return body as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if ((error as Error).name === 'AbortError') {
      throw new Error('The server took too long to respond.');
    }
    const baseMessage =
      'Cannot reach the server. Check your connection and API URL.';
    throw new Error(ENV.IS_DEV ? `${baseMessage} (${ENV.API_URL})` : baseMessage);
  } finally {
    clearTimeout(timer);
  }
}
