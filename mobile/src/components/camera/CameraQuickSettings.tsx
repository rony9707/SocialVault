import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  borderWidths,
  colors,
  fonts,
  radii,
  spacing,
  typeScale,
} from '../../constants/theme';
import type { CameraFacing } from '../../utils/cameraAccess';
import {
  getAspectRatioLabel,
  getGridAccessibilityLabel,
  getGridShortLabel,
  getTimerAccessibilityLabel,
  getTimerShortLabel,
  type CameraAspectRatio,
  type CameraGridMode,
  type CameraTimerSeconds,
} from '../../utils/cameraFeatures';

type CameraQuickSettingsProps = {
  facing: CameraFacing;
  gridMode: CameraGridMode;
  aspectRatio: CameraAspectRatio;
  timerSeconds: CameraTimerSeconds;
  torchEnabled: boolean;
  mirrorFront: boolean;
  shutterSound: boolean;
  afLocked: boolean;
  onCycleGrid: () => void;
  onCycleRatio: () => void;
  onCycleTimer: () => void;
  onToggleTorch: () => void;
  onToggleMirror: () => void;
  onToggleShutterSound: () => void;
  onToggleAfLock: () => void;
};

type SettingChipProps = {
  label: string;
  value: string;
  active?: boolean;
  disabled?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
};

function SettingChip({
  label,
  value,
  active = false,
  disabled = false,
  accessibilityLabel,
  onPress,
}: SettingChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        pressed && !disabled && styles.chipPressed,
        disabled && styles.chipDisabled,
      ]}
    >
      <Text style={[styles.chipSub, active && styles.chipSubActive]}>{label}</Text>
      <Text style={[styles.chipValue, active && styles.chipValueActive]}>
        {value}
      </Text>
    </Pressable>
  );
}

export function CameraQuickSettings({
  facing,
  gridMode,
  aspectRatio,
  timerSeconds,
  torchEnabled,
  mirrorFront,
  shutterSound,
  afLocked,
  onCycleGrid,
  onCycleRatio,
  onCycleTimer,
  onToggleTorch,
  onToggleMirror,
  onToggleShutterSound,
  onToggleAfLock,
}: CameraQuickSettingsProps) {
  const canUseTorch = Platform.OS !== 'web' && facing === 'back';
  const canToggleMirror = Platform.OS !== 'web' && facing === 'front';
  const canToggleAfLock = Platform.OS === 'ios';

  return (
    <View style={styles.bar}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        <SettingChip
          label="GRID"
          value={getGridShortLabel(gridMode)}
          active={gridMode !== 'off'}
          accessibilityLabel={getGridAccessibilityLabel(gridMode)}
          onPress={onCycleGrid}
        />

        <SettingChip
          label="RATIO"
          value={aspectRatio}
          active={aspectRatio !== '4:3'}
          accessibilityLabel={getAspectRatioLabel(aspectRatio)}
          onPress={onCycleRatio}
        />

        <SettingChip
          label="TIMER"
          value={getTimerShortLabel(timerSeconds)}
          active={timerSeconds > 0}
          accessibilityLabel={getTimerAccessibilityLabel(timerSeconds)}
          onPress={onCycleTimer}
        />

        {canUseTorch ? (
          <SettingChip
            label="TORCH"
            value={torchEnabled ? 'ON' : 'OFF'}
            active={torchEnabled}
            accessibilityLabel={torchEnabled ? 'Torch: On' : 'Torch: Off'}
            onPress={onToggleTorch}
          />
        ) : null}

        {canToggleMirror ? (
          <SettingChip
            label="MIRROR"
            value={mirrorFront ? 'ON' : 'OFF'}
            active={mirrorFront}
            accessibilityLabel={
              mirrorFront ? 'Mirror front camera: On' : 'Mirror front camera: Off'
            }
            onPress={onToggleMirror}
          />
        ) : null}

        {Platform.OS !== 'web' ? (
          <SettingChip
            label="SOUND"
            value={shutterSound ? 'ON' : 'MUTE'}
            active={!shutterSound}
            accessibilityLabel={
              shutterSound ? 'Shutter sound: On' : 'Shutter sound: Muted'
            }
            onPress={onToggleShutterSound}
          />
        ) : null}

        {canToggleAfLock ? (
          <SettingChip
            label="FOCUS"
            value={afLocked ? 'LOCK' : 'AUTO'}
            active={afLocked}
            accessibilityLabel={
              afLocked ? 'Autofocus: Locked' : 'Autofocus: Continuous'
            }
            onPress={onToggleAfLock}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: 'rgba(27, 25, 22, 0.92)',
    borderBottomWidth: borderWidths.hairline,
    borderBottomColor: colors.filmEdge,
    paddingVertical: spacing.xs + 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
  },
  chip: {
    minWidth: 60,
    backgroundColor: colors.film,
    borderWidth: borderWidths.hairline,
    borderColor: colors.filmEdge,
    borderRadius: radii.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    alignItems: 'center',
    gap: 1,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipPressed: {
    opacity: 0.78,
  },
  chipDisabled: {
    opacity: 0.4,
  },
  chipSub: {
    color: colors.filmMuted,
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 1,
  },
  chipSubActive: {
    color: colors.primaryText,
  },
  chipValue: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
    letterSpacing: 0.6,
  },
  chipValueActive: {
    color: colors.primaryText,
  },
});
