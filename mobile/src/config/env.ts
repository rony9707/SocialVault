const DEFAULT_API_PORT = '4000';
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export const IS_DEV = Boolean((globalThis as { __DEV__?: boolean }).__DEV__);

function stripTrailingSlashes(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function extractHost(hostUri: string): string | null {
  const trimmed = hostUri.trim();
  if (!trimmed) return null;

  // Handle scheme-prefixed URIs (e.g. exp://192.168.0.108:8081) as well as bare host:port.
  const candidate = trimmed.includes('://') ? trimmed : `http://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return parsed.hostname || null;
  } catch {
    return null;
  }
}

function formatHostForUrl(host: string): string {
  return host.includes(':') && !host.startsWith('[') ? `[${host}]` : host;
}

function getExpoHostUri(): string | undefined {
  try {
    // Load lazily so Node unit tests (tsx) can import env.ts without Expo runtime globals.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Constants = require('expo-constants').default as {
      expoConfig?: { hostUri?: string | null } | null;
      manifest2?: { extra?: { expoClient?: { hostUri?: string | null } | null } | null } | null;
    };
    return (
      Constants?.expoConfig?.hostUri ??
      Constants?.manifest2?.extra?.expoClient?.hostUri ??
      undefined
    );
  } catch {
    return undefined;
  }
}

export function resolveApiUrl({
  configuredUrl = process.env.EXPO_PUBLIC_API_URL,
  hostUri = IS_DEV ? getExpoHostUri() : undefined,
  isDev = IS_DEV,
}: {
  configuredUrl?: string;
  hostUri?: string;
  isDev?: boolean;
} = {}): string {
  const raw = configuredUrl ? stripTrailingSlashes(configuredUrl) : '';
  const fallback = `http://localhost:${DEFAULT_API_PORT}`;

  if (!isDev) {
    return raw || fallback;
  }

  const expoHost = hostUri ? extractHost(hostUri) : null;
  const hasLanHost = Boolean(expoHost && !LOCAL_HOSTNAMES.has(expoHost));

  if (!raw) {
    return hasLanHost && expoHost
      ? `http://${formatHostForUrl(expoHost)}:${DEFAULT_API_PORT}`
      : fallback;
  }

  try {
    const parsed = new URL(raw);
    if (LOCAL_HOSTNAMES.has(parsed.hostname) && hasLanHost && expoHost) {
      parsed.hostname = formatHostForUrl(expoHost);
      return stripTrailingSlashes(parsed.toString());
    }
    return raw;
  } catch {
    return raw;
  }
}

export const ENV = {
  // Backend mounts its routes at /auth/* (see backend/src/index.ts).
  // The Angular app's /api prefix is stripped by its dev proxy, so the mobile app
  // talks to the backend directly. If your deployment serves the backend under a
  // prefix (for example https://example.com/api), include it in EXPO_PUBLIC_API_URL.
  API_URL: resolveApiUrl(),
  IS_DEV,
  REQUEST_TIMEOUT_MS: 15_000,
  LOGOUT_TIMEOUT_MS: 4_000,
  SSO_CALLBACK_PATH: 'sso-callback',
} as const;
