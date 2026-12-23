import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { StateView } from '../components/ui/StateView';
import { colors } from '../constants/theme';
import { CameraRollProvider } from '../context/CameraRollContext';
import { useAuthConfig } from '../hooks/useAuthConfig';
import { logStartupConfig } from '../utils/logger';

// Run synchronously before the async /auth/config request finishes so web OAuth
// popups catch the redirect URL immediately on /sso-callback.
if (Platform.OS === 'web') {
  WebBrowser.maybeCompleteAuthSession();
}

function StartupShell({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: colors.background }}
        edges={['top', 'right', 'bottom', 'left']}
      >
        {children}
        <StatusBar style="dark" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    logStartupConfig(Platform.OS);
  }, []);

  const { publishableKey, error, loading, retry } = useAuthConfig();

  if (loading) {
    return (
      <StartupShell>
        <StateView loading message="Loading SocialVault…" />
      </StartupShell>
    );
  }

  if (error || !publishableKey) {
    return (
      <StartupShell>
        <StateView
          title="Cannot start the app"
          message={error ?? 'Clerk is not configured on the server.'}
          actionLabel="Try again"
          onAction={retry}
        />
      </StartupShell>
    );
  }

  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
        <CameraRollProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          />
        </CameraRollProvider>
      </ClerkProvider>
    </SafeAreaProvider>
  );
}
