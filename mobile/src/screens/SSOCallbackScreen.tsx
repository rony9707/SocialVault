import { useAuth, useClerk, useSignUp } from '@clerk/expo';
import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StateView } from '../components/ui/StateView';
import { ENV } from '../config/env';
import { colors } from '../constants/theme';
import {
  completeSSORedirect,
  parseSSOCallbackParams,
} from '../utils/ssoCallback';

// Allow enough time for ClerkJS initialization plus rotating_token_nonce reload,
// optional sign-up transfer, and setActive() on slow networks.
const CALLBACK_TIMEOUT_MS = ENV.REQUEST_TIMEOUT_MS;

type CallbackState =
  | { status: 'waiting' }
  | { status: 'activated' }
  | { status: 'settle_timed_out' }
  | { status: 'popup_timed_out' }
  | { status: 'timed_out' }
  | { status: 'error'; message: string };

export function SSOCallbackScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const { client, setActive } = useClerk();
  const { signUp } = useSignUp();

  const isWebPopup =
    Platform.OS === 'web' && typeof window !== 'undefined' && Boolean(window.opener);

  // Derive non-popup web callback params during render so missing-nonce and
  // OAuth error states fail immediately without calling setState in an effect.
  const webCallbackParams = useMemo(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || window.opener) {
      return null;
    }
    return parseSSOCallbackParams(window.location.href);
  }, []);

  const initialError =
    webCallbackParams?.kind === 'error' ? webCallbackParams.message : null;

  const [state, setState] = useState<CallbackState>({ status: 'waiting' });
  const handledRef = useRef(false);

  const effectiveState: CallbackState = initialError
    ? { status: 'error', message: initialError }
    : state;

  // Run one timeout timer for the active waiting phase; clear it automatically
  // on any terminal error/timeout state.
  useEffect(() => {
    if (
      effectiveState.status !== 'waiting' &&
      effectiveState.status !== 'activated'
    ) {
      return;
    }

    const timer = setTimeout(() => {
      setState((current) => {
        if (current.status === 'activated') {
          return { status: 'settle_timed_out' };
        }
        if (current.status === 'waiting') {
          return { status: isWebPopup ? 'popup_timed_out' : 'timed_out' };
        }
        return current;
      });
    }, CALLBACK_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [effectiveState.status, isWebPopup]);

  // On web, popup sessions are completed by WebBrowser.maybeCompleteAuthSession()
  // running at module load in _layout.tsx. When there is no popup opener
  // (for example, a same-tab redirect), complete the Clerk OAuth callback here.
  // handledRef prevents double work when StrictMode re-runs this effect.
  useEffect(() => {
    if (
      Platform.OS !== 'web' ||
      !isLoaded ||
      isSignedIn ||
      handledRef.current ||
      webCallbackParams?.kind !== 'nonce' ||
      !client
    ) {
      return;
    }

    handledRef.current = true;

    void completeSSORedirect({
      client,
      signUp,
      setActive,
      rotatingTokenNonce: webCallbackParams.nonce,
    }).then((result) => {
      setState(
        result.ok
          ? { status: 'activated' }
          : { status: 'error', message: result.error },
      );
    });
  }, [client, isLoaded, isSignedIn, setActive, signUp, webCallbackParams]);

  if (isLoaded && isSignedIn) {
    return <Redirect href="/camera" />;
  }

  switch (effectiveState.status) {
    case 'activated':
      return (
        <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
          <StateView loading message="Finishing sign in…" />
        </SafeAreaView>
      );

    case 'settle_timed_out': {
      // On web, do a full reload so Clerk re-hydrates from the session cookie
      // instead of an SPA navigation to /profile that bounces back to / while
      // isSignedIn is still false.
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        return (
          <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
            <StateView
              title="Taking longer than expected"
              message="Your sign-in session was activated, but this screen has not updated yet."
              actionLabel="Refresh session"
              onAction={() => window.location.assign('/profile')}
              secondaryLabel="Back to sign in"
              onSecondary={() => router.replace('/')}
            />
          </SafeAreaView>
        );
      }

      return (
        <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
          <StateView
            title="Taking longer than expected"
            message="Your sign-in session was activated, but the app has not updated yet. Return to sign in to check your session."
            actionLabel="Back to sign in"
            onAction={() => router.replace('/')}
          />
        </SafeAreaView>
      );
    }

    case 'popup_timed_out':
      return (
        <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
          <StateView
            title="You can close this window"
            message="Your sign-in response was sent back to the main window. Return there to continue."
            actionLabel="Close window"
            onAction={() => window.close()}
          />
        </SafeAreaView>
      );

    case 'error':
    case 'timed_out': {
      const message =
        effectiveState.status === 'error'
          ? effectiveState.message
          : !isLoaded
            ? 'Authentication took too long to initialize. Please go back and try again.'
            : 'We could not finish the Google sign-in callback. Please try again or check your Clerk redirect URL settings.';

      return (
        <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
          <StateView
            title="Sign in did not complete"
            message={message}
            actionLabel="Back to sign in"
            onAction={() => router.replace('/')}
          />
        </SafeAreaView>
      );
    }

    case 'waiting':
      return (
        <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
          <StateView loading message="Completing sign in…" />
        </SafeAreaView>
      );
  }
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
