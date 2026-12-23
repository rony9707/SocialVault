import { StyleSheet, View } from 'react-native';

import {
  getFilterPreset,
  type CameraFilterId,
} from '../../utils/cameraFeatures';

type CameraFilterOverlayProps = {
  filterId: CameraFilterId | undefined;
  /** Subtle border vignette is shown only on full review frames, never thumbnails. */
  showVignette?: boolean;
};

/**
 * Optional moody border vignette overlay for full-size film presets.
 * Actual color/B&W transforms are applied via real CSS `filter` on web and
 * React Native's `filter` (ColorMatrixColorFilter/CoreImage) on native images.
 */
export function CameraFilterOverlay({
  filterId,
  showVignette = false,
}: CameraFilterOverlayProps) {
  if (!showVignette) {
    return null;
  }

  const preset = getFilterPreset(filterId);
  if (preset.vignetteOpacity <= 0) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={[
        styles.vignette,
        {
          borderColor: `rgba(14, 13, 12, ${preset.vignetteOpacity})`,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  vignette: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 14,
    borderColor: 'transparent',
  },
});
