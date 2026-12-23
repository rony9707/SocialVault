import { getErrorMessage } from './clerkError';

export type SSOCallbackParamResult =
  | { kind: 'nonce'; nonce: string }
  | { kind: 'error'; message: string };

export function parseSSOCallbackParams(href: string): SSOCallbackParamResult {
  const params = new URL(href).searchParams;
  const oauthError = params.get('error_description') || params.get('error');
  if (oauthError) {
    return { kind: 'error', message: `Google sign in failed: ${oauthError}` };
  }

  const nonce = params.get('rotating_token_nonce');
  if (!nonce) {
    return {
      kind: 'error',
      message: 'Missing sign-in callback token. Please start Google sign-in again.',
    };
  }

  return { kind: 'nonce', nonce };
}

type VerificationLike = {
  status?: string | null;
  error?: {
    code?: string | null;
    meta?: {
      sessionId?: string | null;
    } | null;
  } | null;
};

type SSOResourceLike = {
  status?: string | null;
  createdSessionId?: string | null;
  existingSession?: { sessionId?: string | null } | null;
  firstFactorVerification?: VerificationLike | null;
};

function getExistingSessionId(resource: SSOResourceLike): string | null {
  if (resource.existingSession?.sessionId) {
    return resource.existingSession.sessionId;
  }

  // Legacy SignInResource returned by client.signIn.reload() does not expose
  // SignInFuture's existingSession getter; mirror clerk-js's derivation here.
  const verification = resource.firstFactorVerification;
  if (
    verification?.status === 'failed' &&
    verification.error?.code === 'identifier_already_signed_in' &&
    verification.error.meta?.sessionId
  ) {
    return verification.error.meta.sessionId;
  }

  return null;
}

export type CompleteSSORedirectParams = {
  client: {
    signIn: {
      reload: (args: { rotatingTokenNonce: string }) => Promise<SSOResourceLike>;
    };
  };
  signUp: SSOResourceLike & {
    create: (args: { transfer: boolean }) => Promise<{ error?: unknown }>;
  };
  setActive: (args: { session: string }) => Promise<unknown>;
  rotatingTokenNonce: string;
};

export type CompleteSSORedirectResult =
  | { ok: true }
  | { ok: false; error: string };

export async function completeSSORedirect({
  client,
  signUp,
  setActive,
  rotatingTokenNonce,
}: CompleteSSORedirectParams): Promise<CompleteSSORedirectResult> {
  try {
    const reloaded = await client.signIn.reload({ rotatingTokenNonce });
    const needsTransfer =
      reloaded.firstFactorVerification?.status === 'transferable';

    if (needsTransfer) {
      const { error: signUpError } = await signUp.create({ transfer: true });
      if (signUpError) throw signUpError;
    }

    const ssoResource: SSOResourceLike = needsTransfer ? signUp : reloaded;

    if (ssoResource.createdSessionId) {
      await setActive({ session: ssoResource.createdSessionId });
      return { ok: true };
    }

    const existingSessionId = getExistingSessionId(ssoResource);
    if (existingSessionId) {
      await setActive({ session: existingSessionId });
      return { ok: true };
    }

    if (needsTransfer && signUp.status === 'missing_requirements') {
      return {
        ok: false,
        error:
          'Your account needs additional information before sign-up can finish. Complete it on the web app.',
      };
    }

    if (
      !needsTransfer &&
      (reloaded.status === 'needs_second_factor' ||
        reloaded.status === 'needs_client_trust')
    ) {
      return {
        ok: false,
        error:
          'This account requires an extra verification step before signing in.',
      };
    }

    return {
      ok: false,
      error: needsTransfer
        ? 'Google sign up did not complete. Please go back and try again.'
        : 'Google sign in returned without a session. Make sure the redirect URL is whitelisted in Clerk.',
    };
  } catch (err) {
    return {
      ok: false,
      error:
        getErrorMessage(err) ??
        'We could not finish the Google sign-in callback.',
    };
  }
}
