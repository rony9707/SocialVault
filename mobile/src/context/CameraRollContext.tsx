import { useAuth } from '@clerk/expo';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  addShotToRoll,
  createEmptyCameraRoll,
  removeShotFromRoll,
  type CameraRollState,
  type CapturedShot,
} from '../utils/cameraAccess';

type CameraRollContextValue = {
  shots: CapturedShot[];
  nextFrameNumber: number;
  keepShot: (input: Omit<CapturedShot, 'id' | 'frameCode'>) => void;
  removeShot: (shotId: string) => void;
};

type ScopedRollEntry = {
  scopeKey: string | null;
  roll: CameraRollState;
};

const EMPTY_ROLL = createEmptyCameraRoll();

const CameraRollContext = createContext<CameraRollContextValue | null>(null);

export function CameraRollProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId, sessionId } = useAuth();
  const [entry, setEntry] = useState<ScopedRollEntry>({
    scopeKey: null,
    roll: EMPTY_ROLL,
  });

  // Scope the in-memory roll to the active Clerk session so pressing Back keeps
  // shots intact while signing out or starting a new session isolates/resets them.
  const activeScopeKey =
    isLoaded && isSignedIn && userId && sessionId
      ? `${userId}:${sessionId}`
      : null;

  const visibleRoll =
    activeScopeKey !== null && entry.scopeKey === activeScopeKey
      ? entry.roll
      : EMPTY_ROLL;

  const keepShot = useCallback(
    (input: Omit<CapturedShot, 'id' | 'frameCode'>) => {
      if (!activeScopeKey) return;
      setEntry((current) => {
        const base =
          current.scopeKey === activeScopeKey ? current.roll : EMPTY_ROLL;
        return {
          scopeKey: activeScopeKey,
          roll: addShotToRoll(base, input).state,
        };
      });
    },
    [activeScopeKey],
  );

  const removeShot = useCallback(
    (shotId: string) => {
      if (!activeScopeKey) return;
      setEntry((current) => {
        if (current.scopeKey !== activeScopeKey) {
          return { scopeKey: null, roll: EMPTY_ROLL };
        }
        return {
          scopeKey: activeScopeKey,
          roll: removeShotFromRoll(current.roll, shotId),
        };
      });
    },
    [activeScopeKey],
  );

  const value = useMemo<CameraRollContextValue>(
    () => ({
      shots: visibleRoll.shots,
      nextFrameNumber: visibleRoll.nextFrameNumber,
      keepShot,
      removeShot,
    }),
    [visibleRoll.shots, visibleRoll.nextFrameNumber, keepShot, removeShot],
  );

  return (
    <CameraRollContext.Provider value={value}>
      {children}
    </CameraRollContext.Provider>
  );
}

export function useCameraRoll(): CameraRollContextValue {
  const context = useContext(CameraRollContext);
  if (!context) {
    throw new Error('useCameraRoll must be used inside CameraRollProvider.');
  }
  return context;
}
