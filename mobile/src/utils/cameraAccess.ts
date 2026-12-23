import type { CameraAspectRatio, CameraFilterId } from './cameraFeatures';

export type CameraAccessState = 'loading' | 'unauthorized' | 'authorized';

export type CameraFacing = 'front' | 'back';

export type CameraFlashOption = 'off' | 'auto' | 'on' | 'screen';

export type CapturedShot = {
  id: string;
  uri: string;
  width: number;
  height: number;
  frameCode: string;
  capturedAt: number;
  aspectRatio?: CameraAspectRatio;
  filterId?: CameraFilterId;
  zoomLabel?: string;
  mirrored?: boolean;
};

export type CameraRollState = {
  shots: CapturedShot[];
  nextFrameNumber: number;
};

const FLASH_SEQUENCE: readonly CameraFlashOption[] = ['off', 'auto', 'on'];

export function getCameraAccessState(auth: {
  isLoaded: boolean;
  isSignedIn: boolean | undefined;
}): CameraAccessState {
  if (!auth.isLoaded) {
    return 'loading';
  }
  return auth.isSignedIn ? 'authorized' : 'unauthorized';
}

export function toggleCameraFacing(current: CameraFacing): CameraFacing {
  return current === 'back' ? 'front' : 'back';
}

export function cycleFlashMode(current: CameraFlashOption): CameraFlashOption {
  const index = FLASH_SEQUENCE.indexOf(current);
  const nextIndex = index === -1 ? 0 : (index + 1) % FLASH_SEQUENCE.length;
  return FLASH_SEQUENCE[nextIndex];
}

export function getFlashLabel(mode: CameraFlashOption): string {
  switch (mode) {
    case 'on':
      return 'Flash: On';
    case 'auto':
      return 'Flash: Auto';
    case 'screen':
      return 'Flash: Screen';
    default:
      return 'Flash: Off';
  }
}

export function formatFrameCode(shotNumber: number): string {
  const safeNumber = Math.max(1, Math.floor(shotNumber));
  return `${String(safeNumber).padStart(2, '0')}A`;
}

export function createEmptyCameraRoll(): CameraRollState {
  return {
    shots: [],
    nextFrameNumber: 1,
  };
}

export function addShotToRoll(
  state: CameraRollState,
  input: Omit<CapturedShot, 'id' | 'frameCode'>,
): { state: CameraRollState; shot: CapturedShot } {
  const frameNumber = state.nextFrameNumber;
  const frameCode = formatFrameCode(frameNumber);
  const shot: CapturedShot = {
    ...input,
    id: `${input.capturedAt}-${frameNumber}`,
    frameCode,
  };

  return {
    state: {
      shots: [shot, ...state.shots],
      nextFrameNumber: frameNumber + 1,
    },
    shot,
  };
}

export function removeShotFromRoll(
  state: CameraRollState,
  shotId: string,
): CameraRollState {
  return {
    shots: state.shots.filter((item) => item.id !== shotId),
    // Never decrement nextFrameNumber so deleting a shot cannot cause duplicate frame codes.
    nextFrameNumber: state.nextFrameNumber,
  };
}
