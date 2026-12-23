import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { ENV, getApiConfigInfo } from '../config/env';
import envDefaults from '../config/envDefaults.json';
import {
  logApiError,
  logApiRequest,
  logApiResponse,
  logAuthConfigLoaded,
  logAuthEvent,
  logStartupConfig,
  maskKey,
} from '../utils/logger';

const originalLog = console.log;
const originalWarn = console.warn;

afterEach(() => {
  console.log = originalLog;
  console.warn = originalWarn;
});

function captureConsole() {
  const logs: string[] = [];
  const warns: string[] = [];
  console.log = (...args: unknown[]) => {
    logs.push(args.map(String).join(' '));
  };
  console.warn = (...args: unknown[]) => {
    warns.push(args.map(String).join(' '));
  };
  return { logs, warns };
}

describe('getApiConfigInfo', () => {
  it('reports default source when configuredUrl is unset or empty', () => {
    const info = getApiConfigInfo({
      configuredUrl: '',
      hostUri: '192.168.0.10:8081',
      isDev: true,
      nodeEnv: 'development',
    });

    assert.equal(info.source, 'default');
    assert.equal(info.configuredUrl, null);
    assert.equal(info.apiUrl, envDefaults.defaultApiUrl);
    assert.equal(info.hostUri, '192.168.0.10:8081');
    assert.equal(info.isDev, true);
    assert.equal(info.nodeEnv, 'development');
    assert.equal(info.requestTimeoutMs, ENV.REQUEST_TIMEOUT_MS);
    assert.equal(info.logoutTimeoutMs, ENV.LOGOUT_TIMEOUT_MS);
  });

  it('reports env source for explicit non-local URLs and strips trailing slashes', () => {
    const info = getApiConfigInfo({
      configuredUrl: 'https://api.example.com///',
      hostUri: '192.168.0.10:8081',
      isDev: true,
      nodeEnv: 'production',
    });

    assert.equal(info.source, 'env');
    assert.equal(info.configuredUrl, 'https://api.example.com');
    assert.equal(info.apiUrl, 'https://api.example.com');
    assert.equal(info.nodeEnv, 'production');
  });

  it('reports env source for localhost outside dev builds or without a LAN hostUri', () => {
    const prodInfo = getApiConfigInfo({
      configuredUrl: 'http://localhost:4000',
      hostUri: '192.168.0.10:8081',
      isDev: false,
      nodeEnv: 'production',
    });
    assert.equal(prodInfo.source, 'env');
    assert.equal(prodInfo.apiUrl, 'http://localhost:4000');

    const noHostInfo = getApiConfigInfo({
      configuredUrl: 'http://localhost:4000',
      hostUri: undefined,
      isDev: true,
      nodeEnv: undefined,
    });
    assert.equal(noHostInfo.source, 'env');
    assert.equal(noHostInfo.hostUri, null);
    assert.equal(noHostInfo.nodeEnv, '(unset)');
  });

  it('reports env (LAN rewrite) when localhost is swapped for the Expo host IP in dev', () => {
    const info = getApiConfigInfo({
      configuredUrl: 'http://localhost:4000/api/',
      hostUri: 'exp://192.168.1.42:8081',
      isDev: true,
      nodeEnv: 'development',
    });

    assert.equal(info.source, 'env (LAN rewrite)');
    assert.equal(info.configuredUrl, 'http://localhost:4000/api');
    assert.equal(info.apiUrl, 'http://192.168.1.42:4000/api');
  });
});

describe('maskKey', () => {
  it('masks pk_test_ and pk_live_ prefixes without leaking the key body', () => {
    assert.equal(maskKey('pk_test_secretvalue12345'), 'pk_test_****');
    assert.equal(maskKey('pk_live_anothersecret678'), 'pk_live_****');
  });

  it('handles unrecognized non-empty and empty keys safely', () => {
    assert.equal(maskKey('custom_key_value'), 'configured (masked)');
    assert.equal(maskKey(''), '(empty)');
  });
});

describe('logger dev-only gating and formatting', () => {
  it('emits nothing when isDev is false or using the non-dev test default', () => {
    const { logs, warns } = captureConsole();

    logStartupConfig('android', { isDev: false });
    logApiRequest({
      method: 'GET',
      url: 'http://localhost:4000/auth/config',
      hasToken: false,
      timeoutMs: 15_000,
      isDev: false,
    });
    logApiResponse({
      method: 'GET',
      url: 'http://localhost:4000/auth/config',
      status: 200,
      durationMs: 42,
      isDev: false,
    });
    logApiError({
      method: 'GET',
      url: 'http://localhost:4000/auth/config',
      durationMs: 50,
      reason: 'network',
      message: 'Network request failed',
      isDev: false,
    });
    logAuthEvent('Loading auth config', false);
    logAuthConfigLoaded('pk_test_shouldnotappear', false);

    // Default ENV.IS_DEV is false in Node unit tests.
    logApiRequest({
      method: 'GET',
      url: 'http://localhost:4000/auth/profile',
      hasToken: true,
      timeoutMs: 15_000,
    });

    assert.deepEqual(logs, []);
    assert.deepEqual(warns, []);
  });

  it('logs startup config details and API/auth events in dev mode without leaking secrets', () => {
    const { logs, warns } = captureConsole();
    const configInfo = getApiConfigInfo({
      configuredUrl: 'http://localhost:4000',
      hostUri: 'exp://192.168.1.42:8081',
      isDev: true,
      nodeEnv: 'development',
    });

    logStartupConfig('android', { isDev: true, configInfo });
    logApiRequest({
      method: 'GET',
      url: 'http://192.168.1.42:4000/auth/profile',
      hasToken: true,
      timeoutMs: 15_000,
      isDev: true,
    });
    logApiResponse({
      method: 'GET',
      url: 'http://192.168.1.42:4000/auth/profile',
      status: 200,
      durationMs: 123,
      isDev: true,
    });
    logApiError({
      method: 'GET',
      url: 'http://192.168.1.42:4000/auth/profile',
      durationMs: 88,
      reason: 'http',
      status: 401,
      message: 'Unauthorized',
      isDev: true,
    });
    logApiError({
      method: 'POST',
      url: 'http://192.168.1.42:4000/auth/logout',
      durationMs: 4_001,
      reason: 'timeout',
      message: 'The server took too long to respond.',
      isDev: true,
    });
    logApiError({
      method: 'GET',
      url: 'http://192.168.1.42:4000/auth/config',
      durationMs: 15,
      reason: 'network',
      message: 'Network request failed',
      isDev: true,
    });
    logAuthEvent('Profile loaded', true);
    logAuthConfigLoaded('pk_test_supersecretvalue', true);

    assert.match(logs[0], /Platform:\s+android/);
    assert.match(logs[0], /Backend URL:\s+http:\/\/192\.168\.1\.42:4000/);
    assert.match(logs[0], /Configured:\s+http:\/\/localhost:4000/);
    assert.match(logs[0], /URL source:\s+env \(LAN rewrite\)/);
    assert.match(logs[1], /--> GET http:\/\/192\.168\.1\.42:4000\/auth\/profile \(auth: bearer, timeout: 15000ms\)/);
    assert.match(logs[2], /<-- 200 GET http:\/\/192\.168\.1\.42:4000\/auth\/profile \(123ms\)/);
    assert.match(logs[3], /<!- 401 GET .*Unauthorized/);
    assert.match(logs[4], /<!- TIMEOUT POST .*too long to respond/);
    assert.match(logs[5], /<!- NETWORK GET .*Network request failed/);
    assert.match(logs[6], /\[SocialVault\]\[Auth\] Profile loaded/);
    assert.match(logs[7], /pk_test_\*\*\*\*/);
    assert.doesNotMatch(logs[7], /supersecretvalue/);
    assert.deepEqual(warns, []);
  });
});
