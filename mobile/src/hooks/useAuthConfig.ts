import { useEffect, useState } from 'react';

import { getAuthConfig } from '../services/authService';
import { errorText } from '../utils/clerkError';

export function useAuthConfig() {
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    setLoading(true);
    setError(null);
    setAttempt((value) => value + 1);
  };

  useEffect(() => {
    let cancelled = false;

    getAuthConfig()
      .then((config) => {
        if (cancelled) return;
        if (!config.publishableKey) {
          setError('Clerk is not configured on the server.');
          return;
        }
        setPublishableKey(config.publishableKey);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(errorText(err, 'Unable to load authentication settings.'));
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
