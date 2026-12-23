import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  borderWidths,
  colors,
  fonts,
  radii,
  spacing,
  typeScale,
} from '../../constants/theme';
import {
  CAMERA_FILTERS,
  type CameraFilterId,
} from '../../utils/cameraFeatures';

type CameraFilterStripProps = {
  selected: CameraFilterId;
  onSelect: (id: CameraFilterId) => void;
  /** Light paper surface for the post-capture review screen, dark film strip in viewfinder. */
  variant?: 'dark' | 'light';
};

export function CameraFilterStrip({
  selected,
  onSelect,
  variant = 'dark',
}: CameraFilterStripProps) {
  const isLight = variant === 'light';

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {CAMERA_FILTERS.map((filter) => {
        const isActive = filter.id === selected;
        return (
          <Pressable
            key={filter.id}
            accessibilityRole="button"
            accessibilityLabel={`Filter: ${filter.label}`}
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelect(filter.id)}
            style={({ pressed }) => [
              styles.chip,
              isLight ? styles.chipLight : styles.chipDark,
              isActive && styles.chipActive,
              pressed && styles.chipPressed,
            ]}
          >
            <View
              style={[
                styles.swatch,
                { backgroundColor: filter.swatch },
                isActive && styles.swatchActive,
              ]}
            />
            <Text
              style={[
                styles.label,
                isLight ? styles.labelLight : styles.labelDark,
                isActive && styles.labelActive,
              ]}
            >
              {filter.shortLabel}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm + 1,
    paddingVertical: 5,
    borderRadius: radii.xs,
    borderWidth: borderWidths.hairline,
  },
  chipDark: {
    backgroundColor: colors.filmSurface,
    borderColor: colors.filmEdge,
  },
  chipLight: {
    backgroundColor: colors.surface,
    borderColor: colors.ruleDark,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipPressed: {
    opacity: 0.8,
  },
  swatch: {
    width: 9,
    height: 9,
    borderRadius: 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  swatchActive: {
    borderColor: colors.primaryText,
  },
  label: {
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
    letterSpacing: 0.9,
  },
  labelDark: {
    color: colors.filmText,
  },
  labelLight: {
    color: colors.textSecondary,
  },
  labelActive: {
    color: colors.primaryText,
  },
});
