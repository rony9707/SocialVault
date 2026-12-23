import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import {
  borderWidths,
  colors,
  fonts,
  radii,
  spacing,
  typeScale,
} from '../../constants/theme';

type ButtonVariant = 'primary' | 'ink' | 'secondary' | 'danger';
type ButtonSize = 'sm' | 'md';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leading?: ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

const variantPalette: Record<
  ButtonVariant,
  { bg: string; bgPressed: string; border: string; text: string; shadow: string; spinner: string }
> = {
  primary: {
    bg: colors.primary,
    bgPressed: colors.primaryPressed,
    border: colors.ink,
    text: colors.textOnAccent,
    shadow: colors.ink,
    spinner: colors.textOnAccent,
  },
  ink: {
    bg: colors.film,
    bgPressed: colors.inkSoft,
    border: colors.ink,
    text: colors.filmText,
    shadow: colors.primary,
    spinner: colors.filmText,
  },
  secondary: {
    bg: colors.surface,
    bgPressed: colors.surfaceAlt,
    border: colors.ink,
    text: colors.ink,
    shadow: colors.ink,
    spinner: colors.ink,
  },
  danger: {
    bg: colors.dangerBg,
    bgPressed: colors.primarySoft,
    border: colors.dangerBorder,
    text: colors.dangerText,
    shadow: colors.dangerBorder,
    spinner: colors.dangerText,
  },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leading,
  fullWidth = false,
  style,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const palette = variantPalette[variant];
  const shadowOffset = size === 'sm' ? 2 : 3;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.outer,
        fullWidth && styles.fullWidth,
        { paddingRight: shadowOffset, paddingBottom: shadowOffset },
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          <View
            pointerEvents="none"
            style={[
              styles.shadow,
              {
                top: shadowOffset,
                left: shadowOffset,
                backgroundColor: palette.shadow,
              },
            ]}
          />
          <View
            style={[
              styles.face,
              size === 'sm' ? styles.faceSm : styles.faceMd,
              {
                backgroundColor: pressed && !isDisabled ? palette.bgPressed : palette.bg,
                borderColor: palette.border,
                transform: [
                  { translateX: pressed && !isDisabled ? shadowOffset - 1 : 0 },
                  { translateY: pressed && !isDisabled ? shadowOffset - 1 : 0 },
                ],
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={palette.spinner} size="small" />
            ) : (
              <View style={styles.content}>
                {leading}
                <Text
                  style={[
                    styles.label,
                    size === 'sm' ? styles.labelSm : styles.labelMd,
                    { color: palette.text },
                  ]}
                  numberOfLines={2}
                >
                  {label}
                </Text>
              </View>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
    alignSelf: 'center',
    flexShrink: 0,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  shadow: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderRadius: radii.xs,
  },
  face: {
    borderWidth: borderWidths.heavy,
    borderRadius: radii.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceMd: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: spacing.md + 2,
  },
  faceSm: {
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: {
    fontFamily: fonts.mono,
    fontWeight: '700',
    textTransform: 'uppercase',
    textAlign: 'center',
    flexShrink: 1,
  },
  labelMd: {
    ...typeScale.bodySmall,
    letterSpacing: 0.7,
  },
  labelSm: {
    ...typeScale.label,
    letterSpacing: 0.9,
  },
  disabled: {
    opacity: 0.58,
  },
});
