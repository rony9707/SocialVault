import { useEffect, useState } from 'react';

import { getAuthConfig } from '../services/authService';
import { errorText } from '../utils/clerkError';
import { logAuthConfigLoaded, logAuthEvent } from '../utils/logger';

export function useAuthConfig() {
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    logAuthEvent('Retrying auth config load');
    setLoading(true);
    setError(null);
    setAttempt((value) => value + 1);
  };

  useEffect(() => {
    let cancelled = false;

    logAuthEvent(`Loading auth config (attempt ${attempt + 1})`);
    getAuthConfig()
      .then((config) => {
        if (cancelled) return;
        if (!config.publishableKey) {
          logAuthEvent('Auth config returned empty publishableKey');
          setError('Clerk is not configured on the server.');
          return;
        }
        logAuthConfigLoaded(config.publishableKey);
        setPublishableKey(config.publishableKey);
      })
      .catch((err) => {
        if (!cancelled) {
          const message = errorText(err, 'Unable to load authentication settings.');
          logAuthEvent(`Auth config failed: ${message}`);
          setError(message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return { publishableKey, error, loading, retry };
}
