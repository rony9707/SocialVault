import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  completeSSORedirect,
  parseSSOCallbackParams,
} from '../utils/ssoCallback';

describe('parseSSOCallbackParams', () => {
  it('returns nonce when rotating_token_nonce is present', () => {
    const result = parseSSOCallbackParams(
      'http://localhost:8081/sso-callback?rotating_token_nonce=abc123',
    );
    assert.deepEqual(result, { kind: 'nonce', nonce: 'abc123' });
  });

  it('returns error_description before error when present', () => {
    const result = parseSSOCallbackParams(
      'http://localhost:8081/sso-callback?error=access_denied&error_description=User%20cancelled',
    );
    assert.deepEqual(result, {
      kind: 'error',
      message: 'Google sign in failed: User cancelled',
    });
  });

  it('falls back to error param when error_description is absent', () => {
    const result = parseSSOCallbackParams(
      'http://localhost:8081/sso-callback?error=access_denied',
    );
    assert.deepEqual(result, {
      kind: 'error',
      message: 'Google sign in failed: access_denied',
    });
  });

  it('returns error immediately when rotating_token_nonce is missing', () => {
    const result = parseSSOCallbackParams('http://localhost:8081/sso-callback');
    assert.equal(result.kind, 'error');
    if (result.kind === 'error') {
      assert.match(result.message, /Missing sign-in callback token/);
    }
  });
});

describe('completeSSORedirect', () => {
  it('activates createdSessionId for an existing user', async () => {
    const activated: string[] = [];
    const result = await completeSSORedirect({
      client: {
        signIn: {
          reload: async () => ({
            status: 'complete',
            createdSessionId: 'sess_existing',
            firstFactorVerification: { status: 'verified' },
          }),
        },
      },
      signUp: { create: async () => ({}) },
      setActive: async ({ session }) => {
        activated.push(session);
      },
      rotatingTokenNonce: 'nonce_1',
    });

    assert.deepEqual(result, { ok: true });
    assert.deepEqual(activated, ['sess_existing']);
  });

  it('transfers transferable sign-in to sign-up and activates new session', async () => {
    const activated: string[] = [];
    let transferred = false;
    const signUp = {
      status: null as string | null,
      createdSessionId: null as string | null,
      create: async ({ transfer }: { transfer: boolean }) => {
        transferred = transfer;
        signUp.status = 'complete';
        signUp.createdSessionId = 'sess_new';
        return {};
      },
    };

    const result = await completeSSORedirect({
      client: {
        signIn: {
          reload: async () => ({
            firstFactorVerification: { status: 'transferable' },
          }),
        },
      },
      signUp,
      setActive: async ({ session }) => {
        activated.push(session);
      },
      rotatingTokenNonce: 'nonce_2',
    });

    assert.equal(transferred, true);
    assert.deepEqual(result, { ok: true });
    assert.deepEqual(activated, ['sess_new']);
  });

  it('activates existingSession from legacy signIn.reload identifier_already_signed_in error', async () => {
    const activated: string[] = [];
    const result = await completeSSORedirect({
      client: {
        signIn: {
          reload: async () => ({
            status: 'needs_first_factor',
            createdSessionId: null,
            firstFactorVerification: {
              status: 'failed',
              error: {
                code: 'identifier_already_signed_in',
                meta: { sessionId: 'sess_legacy_existing' },
              },
            },
          }),
        },
      },
      signUp: { create: async () => ({}) },
      setActive: async ({ session }) => {
        activated.push(session);
      },
      rotatingTokenNonce: 'nonce_3b',
    });

    assert.deepEqual(result, { ok: true });
    assert.deepEqual(activated, ['sess_legacy_existing']);
  });

  it('activates existingSession when createdSessionId is absent on signUp future resource', async () => {
    const activated: string[] = [];
    const result = await completeSSORedirect({
      client: {
        signIn: {
          reload: async () => ({
            firstFactorVerification: { status: 'transferable' },
          }),
        },
      },
      signUp: {
        existingSession: { sessionId: 'sess_signup_existing' },
        create: async () => ({}),
      },
      setActive: async ({ session }) => {
        activated.push(session);
      },
      rotatingTokenNonce: 'nonce_3c',
    });

    assert.deepEqual(result, { ok: true });
    assert.deepEqual(activated, ['sess_signup_existing']);
  });

  it('returns a clear error when sign-up has missing_requirements', async () => {
    const signUp = {
      status: 'missing_requirements',
      createdSessionId: null,
      create: async () => ({}),
    };

    const result = await completeSSORedirect({
      client: {
        signIn: {
          reload: async () => ({
            firstFactorVerification: { status: 'transferable' },
          }),
        },
      },
      signUp,
      setActive: async () => {},
      rotatingTokenNonce: 'nonce_4',
    });

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.error, /additional information/);
    }
  });

  it('returns a clear error for needs_second_factor', async () => {
    const result = await completeSSORedirect({
      client: {
        signIn: {
          reload: async () => ({
            status: 'needs_second_factor',
            createdSessionId: null,
            firstFactorVerification: { status: 'verified' },
          }),
        },
      },
      signUp: { create: async () => ({}) },
      setActive: async () => {},
      rotatingTokenNonce: 'nonce_5',
    });

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.error, /extra verification step/);
    }
  });

  it('surfaces errors returned by signUp.create', async () => {
    const result = await completeSSORedirect({
      client: {
        signIn: {
          reload: async () => ({
            firstFactorVerification: { status: 'transferable' },
          }),
        },
      },
      signUp: {
        create: async () => ({
          error: { longMessage: 'Sign up is blocked for this domain.' },
        }),
      },
      setActive: async () => {},
      rotatingTokenNonce: 'nonce_6',
    });

    assert.deepEqual(result, {
      ok: false,
      error: 'Sign up is blocked for this domain.',
    });
  });

  it('surfaces errors thrown by client.signIn.reload', async () => {
    const result = await completeSSORedirect({
      client: {
        signIn: {
          reload: async () => {
            throw { message: 'Invalid rotating token nonce' };
          },
        },
      },
      signUp: { create: async () => ({}) },
      setActive: async () => {},
      rotatingTokenNonce: 'bad_nonce',
    });

    assert.deepEqual(result, {
      ok: false,
      error: 'Invalid rotating token nonce',
    });
  });
});
