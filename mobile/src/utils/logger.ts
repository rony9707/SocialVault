import { ENV, type ApiConfigInfo, getApiConfigInfo } from '../config/env';

let hasLoggedStartup = false;

export function maskKey(key: string): string {
  const match = /^(pk_(?:test|live)_)/.exec(key);
  if (match) {
    return `${match[1]}****`;
  }
  return key ? 'configured (masked)' : '(empty)';
}

export function logStartupConfig(
  platform: string,
  options?: { isDev?: boolean; configInfo?: ApiConfigInfo },
): void {
  const isDev = options?.isDev ?? ENV.IS_DEV;
  if (!isDev) return;

  if (!options) {
    if (hasLoggedStartup) return;
    hasLoggedStartup = true;
  }

  const info = options?.configInfo ?? getApiConfigInfo();
  const lines = [
    '[SocialVault] ── Runtime Config ──────────────────────────',
    `[SocialVault] Platform:     ${platform}`,
    `[SocialVault] Mode:         ${info.nodeEnv} (__DEV__=${String(info.isDev)})`,
    `[SocialVault] Backend URL:  ${info.apiUrl}`,
    `[SocialVault] Configured:   ${info.configuredUrl ?? '(unset)'}`,
    `[SocialVault] URL source:   ${info.source}`,
    `[SocialVault] Expo hostUri: ${info.hostUri ?? '(none)'}`,
    `[SocialVault] Timeouts:     request=${info.requestTimeoutMs}ms, logout=${info.logoutTimeoutMs}ms`,
    '[SocialVault] ────────────────────────────────────────────',
  ];
  console.log(lines.join('\n'));
}

export function logApiRequest({
  method,
  url,
  hasToken,
  timeoutMs,
  isDev = ENV.IS_DEV,
}: {
  method: string;
  url: string;
  hasToken: boolean;
  timeoutMs: number;
  isDev?: boolean;
}): void {
  if (!isDev) return;
  console.log(
    `[SocialVault][API] --> ${method} ${url} (auth: ${hasToken ? 'bearer' : 'none'}, timeout: ${timeoutMs}ms)`,
  );
}

export function logApiResponse({
  method,
  url,
  status,
  durationMs,
  isDev = ENV.IS_DEV,
}: {
  method: string;
  url: string;
  status: number;
  durationMs: number;
  isDev?: boolean;
}): void {
  if (!isDev) return;
  console.log(`[SocialVault][API] <-- ${status} ${method} ${url} (${durationMs}ms)`);
}

export function logApiError({
  method,
  url,
  durationMs,
  reason,
  status,
  message,
  isDev = ENV.IS_DEV,
}: {
  method: string;
  url: string;
  durationMs: number;
  reason: 'http' | 'timeout' | 'network';
  status?: number;
  message: string;
  isDev?: boolean;
}): void {
  if (!isDev) return;
  const label =
    reason === 'http'
      ? String(status ?? 'HTTP')
      : reason === 'timeout'
        ? 'TIMEOUT'
        : 'NETWORK';
  console.log(
    `[SocialVault][API] <!- ${label} ${method} ${url} (${durationMs}ms) — ${message}`,
  );
}

export function logAuthEvent(message: string, isDev = ENV.IS_DEV): void {
  if (!isDev) return;
  console.log(`[SocialVault][Auth] ${message}`);
}

export function logAuthConfigLoaded(publishableKey: string, isDev = ENV.IS_DEV): void {
  if (!isDev) return;
  console.log(
    `[SocialVault][Auth] Clerk config loaded (publishableKey: ${maskKey(publishableKey)})`,
  );
}
