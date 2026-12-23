import { useAuth, useClerk } from '@clerk/expo';
import { useEffect, useState } from 'react';

import {
  getProfile,
  loginWithBackend,
  logoutFromBackend,
} from '../services/authService';
import type { Profile } from '../types/auth';
import { errorText } from '../utils/clerkError';
import { logAuthEvent } from '../utils/logger';

type ProfileStatus = 'loading' | 'ready' | 'error';

export function useProfile() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();

  const [status, setStatus] = useState<ProfileStatus>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    setStatus('loading');
    setError('');
    setAttempt((value) => value + 1);
  };

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let cancelled = false;

    getToken()
      .then(async (token) => {
        if (cancelled) return;
        if (!token) {
          throw new Error('Missing session token. Sign in again.');
        }

        // Create or update the local SocialVault user and update lastLogin.
        logAuthEvent('Syncing session with backend (/auth/login)');
        const login = await loginWithBackend(token);
        if (!login.authenticated) {
          throw new Error(login.message || 'Backend authentication failed.');
        }

        const response = await getProfile(token);
        if (!cancelled) {
          logAuthEvent('Profile loaded');
          setProfile(response.data);
          setStatus('ready');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const message = errorText(err, 'Unable to load your profile.');
          logAuthEvent(`Profile load failed: ${message}`);
          setError(message);
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, getToken, attempt]);

  async function handleLogout() {
    setLoggingOut(true);
    setError('');
    try {
      const token = await getToken();
      if (token) {
        try {
          await logoutFromBackend(token);
        } catch (err) {
          // Still sign out of Clerk when the backend call fails.
          console.warn('Backend logout failed:', err);
        }
      }
      await signOut();
    } catch (err) {
      setError(errorText(err, 'Unable to sign out.'));
      setLoggingOut(false);
    }
  }

  return {
    isLoaded,
    isSignedIn,
    status,
    profile,
    error,
    loggingOut,
    retry,
    handleLogout,
  };
}
