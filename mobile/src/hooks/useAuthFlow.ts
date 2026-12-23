import { useSSO } from '@clerk/expo/experimental';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { ENV } from '../config/env';
import { getErrorMessage } from '../utils/clerkError';

export function useAuthFlow() {
  const { startSSOFlow } = useSSO();
  const [formError, setFormError] = useState<string | null>(null);
  const [ssoBusy, setSsoBusy] = useState(false);

  // Warm up the in-app browser on Android for faster OAuth redirects.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  async function handleGoogle() {
    setFormError(null);
    setSsoBusy(true);
    try {
      const redirectUrl = AuthSession.makeRedirectUri({
        path: ENV.SSO_CALLBACK_PATH,
      });

      if (__DEV__) {
        console.log('[Auth] Starting Google SSO with redirectUrl:', redirectUrl);
      }

      const { createdSessionId, authSessionResult } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl,
      });

      if (createdSessionId) return;

      if (authSessionResult && authSessionResult.type !== 'success') {
        if (
          authSessionResult.type === 'dismiss' ||
          authSessionResult.type === 'cancel'
        ) {
          setFormError('Google sign in was cancelled.');
        } else {
          setFormError(
            'Google sign in did not finish. Check that this redirect URL is allowed in Clerk.',
          );
        }
        return;
      }

      setFormError(
        'Google sign in did not finish. Check that this redirect URL is allowed in Clerk.',
      );
    } catch (err) {
      if (__DEV__) {
        console.warn('[Auth] Google SSO failed:', err);
      }
      setFormError(getErrorMessage(err) ?? 'Google sign in failed.');
    } finally {
      setSsoBusy(false);
    }
  }

  return {
    busy: ssoBusy,
    error: formError,
    handleGoogle,
  };
}
