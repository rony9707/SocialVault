import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  borderWidths,
  colors,
  fonts,
  radii,
  spacing,
} from '../../constants/theme';
import {
  ZOOM_STEP,
  formatZoomLabel,
  getAvailableZoomPresets,
  stepZoom,
  type ZoomPreset,
} from '../../utils/cameraFeatures';

type CameraZoomBarProps = {
  zoom: number;
  hasUltraWide: boolean;
  usingUltraWide: boolean;
  compact?: boolean;
  disabled?: boolean;
  onChangeZoom: (nextZoom: number, useUltraWide?: boolean) => void;
};

export function CameraZoomBar({
  zoom,
  hasUltraWide,
  usingUltraWide,
  compact = false,
  disabled = false,
  onChangeZoom,
}: CameraZoomBarProps) {
  const presets = getAvailableZoomPresets(hasUltraWide);
  const currentLabel = formatZoomLabel(zoom, { usingUltraWide });

  const isPresetActive = (preset: ZoomPreset) => {
    if (preset.prefersUltraWide) {
      return usingUltraWide && zoom === 0;
    }
    if (preset.id === '0') {
      return !usingUltraWide && Math.abs(zoom - preset.zoom) < 0.03;
    }
    return Math.abs(zoom - preset.zoom) < 0.03;
  };

  return (
    <View
      style={[
        styles.wrap,
        compact && styles.wrapCompact,
        disabled && styles.disabled,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Decrease zoom"
        disabled={disabled || (zoom <= 0 && !usingUltraWide)}
        onPress={() => onChangeZoom(stepZoom(zoom, -ZOOM_STEP), false)}
        style={({ pressed }) => [
          styles.stepButton,
          pressed && styles.pressed,
          (disabled || (zoom <= 0 && !usingUltraWide)) && styles.stepDisabled,
        ]}
      >
        <Text style={styles.stepText}>−</Text>
      </Pressable>

      <View style={styles.presets}>
        {presets.map((preset) => {
          const active = isPresetActive(preset);
          return (
            <Pressable
              key={preset.id}
              accessibilityRole="button"
              accessibilityLabel={
                preset.prefersUltraWide
                  ? 'Ultra-wide lens'
                  : `Zoom ${preset.label}`
              }
              accessibilityState={{ selected: active }}
              disabled={disabled}
              onPress={() =>
                onChangeZoom(preset.zoom, Boolean(preset.prefersUltraWide))
              }
              style={({ pressed }) => [
                styles.presetButton,
                compact && styles.presetButtonCompact,
                active && styles.presetButtonActive,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  active && styles.presetTextActive,
                ]}
              >
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Increase zoom"
        disabled={disabled || zoom >= 1}
        onPress={() => onChangeZoom(stepZoom(zoom, ZOOM_STEP), false)}
        style={({ pressed }) => [
          styles.stepButton,
          pressed && styles.pressed,
          (disabled || zoom >= 1) && styles.stepDisabled,
        ]}
      >
        <Text style={styles.stepText}>+</Text>
      </Pressable>

      {!compact ? (
        <View style={styles.readout}>
          <Text style={styles.readoutText}>{currentLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(27, 25, 22, 0.82)',
    borderWidth: borderWidths.hairline,
    borderColor: colors.filmEdge,
    borderRadius: radii.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    gap: spacing.xs,
  },
  wrapCompact: {
    paddingVertical: 2,
    gap: 3,
  },
  disabled: {
    opacity: 0.45,
  },
  stepButton: {
    width: 26,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.xs,
    backgroundColor: colors.filmSurface,
    borderWidth: borderWidths.hairline,
    borderColor: colors.filmEdge,
  },
  stepDisabled: {
    opacity: 0.4,
  },
  stepText: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 15,
  },
  presets: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  presetButton: {
    minWidth: 34,
    height: 24,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.xs,
  },
  presetButtonCompact: {
    minWidth: 30,
    paddingHorizontal: 4,
  },
  presetButtonActive: {
    backgroundColor: colors.primary,
  },
  presetText: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  presetTextActive: {
    color: colors.textOnAccent,
  },
  readout: {
    minWidth: 36,
    alignItems: 'center',
    paddingLeft: 5,
    paddingRight: 3,
    borderLeftWidth: borderWidths.hairline,
    borderLeftColor: colors.filmEdge,
  },
  readoutText: {
    color: colors.amberSoft,
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
