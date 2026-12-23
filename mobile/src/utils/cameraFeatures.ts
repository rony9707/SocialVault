import type { FilterFunction } from 'react-native';

import type { CameraFacing, CameraFlashOption } from './cameraAccess';

/* -------------------------------------------------------------------------- */
/* 1. Composition Grid                                                        */
/* -------------------------------------------------------------------------- */

export type CameraGridMode = 'off' | 'thirds' | 'golden' | 'crosshair';

export const CAMERA_GRID_SEQUENCE: readonly CameraGridMode[] = [
  'off',
  'thirds',
  'golden',
  'crosshair',
];

export function cycleGridMode(current: CameraGridMode): CameraGridMode {
  const index = CAMERA_GRID_SEQUENCE.indexOf(current);
  const nextIndex =
    index === -1 ? 0 : (index + 1) % CAMERA_GRID_SEQUENCE.length;
  return CAMERA_GRID_SEQUENCE[nextIndex];
}

export function getGridShortLabel(mode: CameraGridMode): string {
  switch (mode) {
    case 'thirds':
      return '3×3';
    case 'golden':
      return 'PHI';
    case 'crosshair':
      return 'CROSS';
    default:
      return 'OFF';
  }
}

export function getGridAccessibilityLabel(mode: CameraGridMode): string {
  switch (mode) {
    case 'thirds':
      return 'Grid: Rule of thirds';
    case 'golden':
      return 'Grid: Golden ratio';
    case 'crosshair':
      return 'Grid: Center crosshair';
    default:
      return 'Grid: Off';
  }
}

/**
 * Fractional guide line positions (0..1) inside the active viewfinder frame.
 */
export function getGridLinePositions(mode: CameraGridMode): {
  vertical: readonly number[];
  horizontal: readonly number[];
} {
  switch (mode) {
    case 'thirds':
      return {
        vertical: [1 / 3, 2 / 3],
        horizontal: [1 / 3, 2 / 3],
      };
    case 'golden':
      return {
        vertical: [0.382, 0.618],
        horizontal: [0.382, 0.618],
      };
    case 'crosshair':
      return {
        vertical: [0.5],
        horizontal: [0.5],
      };
    default:
      return {
        vertical: [],
        horizontal: [],
      };
  }
}

/* -------------------------------------------------------------------------- */
/* 2. Aspect Ratio                                                            */
/* -------------------------------------------------------------------------- */

export type CameraAspectRatio = '4:3' | '16:9' | '1:1';

export const CAMERA_ASPECT_RATIOS: readonly CameraAspectRatio[] = [
  '4:3',
  '16:9',
  '1:1',
];

export function cycleAspectRatio(
  current: CameraAspectRatio,
): CameraAspectRatio {
  const index = CAMERA_ASPECT_RATIOS.indexOf(current);
  const nextIndex =
    index === -1 ? 0 : (index + 1) % CAMERA_ASPECT_RATIOS.length;
  return CAMERA_ASPECT_RATIOS[nextIndex];
}

/**
 * Numeric portrait width / height ratio for viewfinder framing masks.
 */
export function getAspectRatioValue(ratio: CameraAspectRatio): number {
  switch (ratio) {
    case '1:1':
      return 1;
    case '16:9':
      return 9 / 16;
    default:
      return 3 / 4;
  }
}

/**
 * Returns the width/height aspect ratio for the review image frame so it
 * matches the shot's selected framing ratio and captured orientation.
 */
export function getReviewFrameAspectRatio(
  ratio: CameraAspectRatio,
  width: number,
  height: number,
): number {
  if (ratio === '1:1') {
    return 1;
  }
  const portraitRatio = getAspectRatioValue(ratio);
  const isLandscape = width > 0 && height > 0 && width > height;
  return isLandscape ? 1 / portraitRatio : portraitRatio;
}

export function getAspectRatioLabel(ratio: CameraAspectRatio): string {
  switch (ratio) {
    case '16:9':
      return 'Aspect ratio: 16:9 wide';
    case '1:1':
      return 'Aspect ratio: 1:1 square';
    default:
      return 'Aspect ratio: 4:3 standard';
  }
}

/**
 * Computes dark-matte mask insets so the active framing window matches the
 * chosen aspect ratio cleanly inside any container orientation.
 */
export function getAspectMaskInsets(
  containerWidth: number,
  containerHeight: number,
  ratio: CameraAspectRatio,
): { top: number; bottom: number; left: number; right: number } {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }

  const isLandscape = containerWidth > containerHeight;
  const targetRatio = isLandscape
    ? 1 / getAspectRatioValue(ratio)
    : getAspectRatioValue(ratio);
  const currentRatio = containerWidth / containerHeight;

  if (Math.abs(currentRatio - targetRatio) < 0.01) {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }

  if (currentRatio > targetRatio) {
    const frameWidth = containerHeight * targetRatio;
    const inset = Math.max(0, (containerWidth - frameWidth) / 2);
    return { top: 0, bottom: 0, left: inset, right: inset };
  }

  const frameHeight = containerWidth / targetRatio;
  const inset = Math.max(0, (containerHeight - frameHeight) / 2);
  return { top: inset, bottom: inset, left: 0, right: 0 };
}

/* -------------------------------------------------------------------------- */
/* 3. Normalized Zoom & iOS Lens Controls                                     */
/* -------------------------------------------------------------------------- */

export type ZoomPreset = {
  id: 'uw' | '0' | '25' | '50' | '75';
  label: string;
  /** Normalized CameraView zoom prop in [0, 1]. */
  zoom: number;
  /** Prefer iOS ultra-wide physical lens when available. */
  prefersUltraWide?: boolean;
};

/**
 * expo-camera exposes zoom only as a normalized 0..1 fraction of the device's
 * max zoom (not optical magnification), so presets use honest percentages
 * except "UW" which activates the physical ultra-wide lens on iOS.
 */
export const ZOOM_PRESETS: readonly ZoomPreset[] = [
  { id: 'uw', label: 'UW', zoom: 0, prefersUltraWide: true },
  { id: '0', label: '0%', zoom: 0 },
  { id: '25', label: '25%', zoom: 0.25 },
  { id: '50', label: '50%', zoom: 0.5 },
  { id: '75', label: '75%', zoom: 0.75 },
];

export const ZOOM_STEP = 0.05;

export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function stepZoom(current: number, delta: number): number {
  return clampZoom(current + delta);
}

/**
 * Formats normalized zoom [0..1] honestly as a percentage of device max zoom.
 * Returns "UW" when an iOS ultra-wide lens is active at zoom 0.
 */
export function formatZoomLabel(
  zoom: number,
  options?: { usingUltraWide?: boolean },
): string {
  const safe = clampZoom(zoom);
  if (options?.usingUltraWide && safe === 0) {
    return 'UW';
  }
  return `${Math.round(safe * 100)}%`;
}

export function getAvailableZoomPresets(hasUltraWide: boolean): ZoomPreset[] {
  return ZOOM_PRESETS.filter((preset) =>
    preset.prefersUltraWide ? hasUltraWide : true,
  );
}

export function findUltraWideLensId(
  lenses: readonly { deviceType: string; localizedName?: string }[],
): string | null {
  const match = lenses.find((lens) => {
    const dt = lens.deviceType.toLowerCase();
    const name = (lens.localizedName ?? '').toLowerCase();
    return dt.includes('ultrawide') || name.includes('ultra wide');
  });
  return match?.deviceType ?? null;
}

/* -------------------------------------------------------------------------- */
/* 4. Flash & Torch                                                           */
/* -------------------------------------------------------------------------- */

const BACK_FLASH_SEQUENCE: readonly CameraFlashOption[] = ['off', 'auto', 'on'];
const FRONT_FLASH_SEQUENCE: readonly CameraFlashOption[] = ['off', 'screen'];

export function getAvailableFlashModes(
  facing: CameraFacing,
  platform: string,
): readonly CameraFlashOption[] {
  if (facing === 'front') {
    return FRONT_FLASH_SEQUENCE;
  }
  if (platform === 'web') {
    return ['off'];
  }
  return BACK_FLASH_SEQUENCE;
}

export function cycleFlashForFacing(
  current: CameraFlashOption,
  facing: CameraFacing,
  platform: string,
): CameraFlashOption {
  const options = getAvailableFlashModes(facing, platform);
  const index = options.indexOf(current);
  const nextIndex = index === -1 ? 0 : (index + 1) % options.length;
  return options[nextIndex];
}

export function getFlashShortLabel(mode: CameraFlashOption): string {
  switch (mode) {
    case 'screen':
      return 'SCRN';
    case 'auto':
      return 'AUTO';
    case 'on':
      return 'ON';
    default:
      return 'OFF';
  }
}

export function shouldTriggerScreenFlash(
  facing: CameraFacing,
  flash: CameraFlashOption,
): boolean {
  return facing === 'front' && flash === 'screen';
}

/* -------------------------------------------------------------------------- */
/* 5. Self-Timer                                                              */
/* -------------------------------------------------------------------------- */

export type CameraTimerSeconds = 0 | 3 | 10;

export const CAMERA_TIMER_SEQUENCE: readonly CameraTimerSeconds[] = [0, 3, 10];

export function cycleTimerSeconds(
  current: CameraTimerSeconds,
): CameraTimerSeconds {
  const index = CAMERA_TIMER_SEQUENCE.indexOf(current);
  const nextIndex =
    index === -1 ? 0 : (index + 1) % CAMERA_TIMER_SEQUENCE.length;
  return CAMERA_TIMER_SEQUENCE[nextIndex];
}

export function getTimerShortLabel(seconds: CameraTimerSeconds): string {
  return seconds === 0 ? 'OFF' : `${seconds}S`;
}

export function getTimerAccessibilityLabel(
  seconds: CameraTimerSeconds,
): string {
  return seconds === 0 ? 'Self-timer: Off' : `Self-timer: ${seconds} seconds`;
}

/* -------------------------------------------------------------------------- */
/* 6. Film Color Filters (Real CSS on Web + RN ColorMatrix Filter on Native)  */
/* -------------------------------------------------------------------------- */

export type CameraFilterId =
  | 'original'
  | 'vivid'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'vintage'
  | 'fade'
  | 'noir';

export type CameraFilterPreset = {
  id: CameraFilterId;
  label: string;
  shortLabel: string;
  /** CSS filter string for web `<video>` live preview and `<Image>` views. */
  cssFilter: string;
  /** React Native 0.88+ GPU FilterFunction array for native `<Image>` views. */
  nativeFilter: readonly FilterFunction[];
  /** Optional subtle vignette border opacity (0..1) on full review frames only. */
  vignetteOpacity: number;
  /** Representative swatch color for the filter selector chip. */
  swatch: string;
};

export const CAMERA_FILTERS: readonly CameraFilterPreset[] = [
  {
    id: 'original',
    label: 'Original',
    shortLabel: 'ORIG',
    cssFilter: 'none',
    nativeFilter: [],
    vignetteOpacity: 0,
    swatch: '#70685B',
  },
  {
    id: 'vivid',
    label: 'Vivid',
    shortLabel: 'VIVID',
    cssFilter: 'contrast(1.14) saturate(1.38) brightness(1.03)',
    nativeFilter: [{ contrast: 1.14 }, { saturate: 1.38 }, { brightness: 1.03 }],
    vignetteOpacity: 0.08,
    swatch: '#C7341B',
  },
  {
    id: 'warm',
    label: 'Warm',
    shortLabel: 'WARM',
    cssFilter: 'sepia(0.28) saturate(1.24) brightness(1.04) contrast(1.03)',
    nativeFilter: [
      { sepia: 0.28 },
      { saturate: 1.24 },
      { brightness: 1.04 },
      { contrast: 1.03 },
    ],
    vignetteOpacity: 0.1,
    swatch: '#9E6814',
  },
  {
    id: 'cool',
    label: 'Cool',
    shortLabel: 'COOL',
    cssFilter: 'hue-rotate(12deg) saturate(0.9) brightness(1.02) contrast(1.08)',
    nativeFilter: [
      { hueRotate: 12 },
      { saturate: 0.9 },
      { brightness: 1.02 },
      { contrast: 1.08 },
    ],
    vignetteOpacity: 0.08,
    swatch: '#2C5E8A',
  },
  {
    id: 'bw',
    label: 'B&W',
    shortLabel: 'B&W',
    cssFilter: 'grayscale(1) contrast(1.12)',
    nativeFilter: [{ grayscale: 1 }, { contrast: 1.12 }],
    vignetteOpacity: 0.14,
    swatch: '#4A4642',
  },
  {
    id: 'vintage',
    label: 'Vintage',
    shortLabel: 'VINT',
    cssFilter: 'sepia(0.58) contrast(0.94) brightness(0.98) saturate(0.86)',
    nativeFilter: [
      { sepia: 0.58 },
      { contrast: 0.94 },
      { brightness: 0.98 },
      { saturate: 0.86 },
    ],
    vignetteOpacity: 0.22,
    swatch: '#8A6744',
  },
  {
    id: 'fade',
    label: 'Fade',
    shortLabel: 'FADE',
    cssFilter: 'contrast(0.82) brightness(1.08) saturate(0.75)',
    nativeFilter: [{ contrast: 0.82 }, { brightness: 1.08 }, { saturate: 0.75 }],
    vignetteOpacity: 0.06,
    swatch: '#B8B0A2',
  },
  {
    id: 'noir',
    label: 'Noir',
    shortLabel: 'NOIR',
    cssFilter: 'grayscale(1) contrast(1.42) brightness(0.9)',
    nativeFilter: [{ grayscale: 1 }, { contrast: 1.42 }, { brightness: 0.9 }],
    vignetteOpacity: 0.3,
    swatch: '#1B1916',
  },
];

export function getFilterPreset(
  id: CameraFilterId | undefined,
): CameraFilterPreset {
  return CAMERA_FILTERS.find((item) => item.id === id) ?? CAMERA_FILTERS[0];
}

/* -------------------------------------------------------------------------- */
/* 7. Shot Metadata Formatting                                                */
/* -------------------------------------------------------------------------- */

export function formatShotTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}
