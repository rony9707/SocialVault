import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  borderWidths,
  colors,
  fonts,
  spacing,
  typeScale,
} from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import { Button } from './Button';
import { FilmStrip, HardShadowFrame, StampBadge, VaultMark } from './PrintElements';

type StateViewProps = {
  loading?: boolean;
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  secondaryDisabled?: boolean;
};

export function StateView({
  loading = false,
  title,
  message,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  secondaryDisabled = false,
}: StateViewProps) {
  const { gutter, isCompact, narrowCardMaxWidth } = useResponsive();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.centered,
        { paddingHorizontal: gutter, paddingVertical: spacing.xl },
      ]}
    >
      <View style={[styles.cardWrap, { maxWidth: narrowCardMaxWidth }]}>
        <HardShadowFrame offset={isCompact ? 4 : 6} backgroundColor={colors.surface}>
          <FilmStrip
            compact
            code={loading ? 'SV-400 · DEVELOPING' : 'SV-400 · STATUS NOTICE'}
          />

          <View style={[styles.body, isCompact && styles.bodyCompact]}>
            {loading ? (
              <View style={styles.loaderRow}>
                <VaultMark size={44} />
                <ActivityIndicator color={colors.primary} size="small" />
              </View>
            ) : (
              <StampBadge label="Action required" tone="accent" dot />
            )}

            {title ? <Text style={[styles.title, isCompact && styles.titleCompact]}>{title}</Text> : null}

            <Text style={styles.message}>{message}</Text>

            {actionLabel && onAction ? (
              <Button
                label={actionLabel}
                onPress={onAction}
                variant="primary"
                fullWidth
                style={styles.action}
              />
            ) : null}

            {secondaryLabel && onSecondary ? (
              <Pressable
                accessibilityRole="button"
                onPress={onSecondary}
                disabled={secondaryDisabled}
                style={styles.linkButton}
              >
                <Text style={styles.link}>{secondaryLabel.toUpperCase()}</Text>
              </Pressable>
            ) : null}
          </View>
        </HardShadowFrame>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrap: {
    width: '100%',
  },
  body: {
    padding: spacing.xl,
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  bodyCompact: {
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  loaderRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.xs,
    borderBottomWidth: borderWidths.hairline,
    borderBottomColor: colors.rule,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '700',
  },
  titleCompact: {
    fontSize: 21,
    lineHeight: 26,
  },
  message: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    ...typeScale.body,
  },
  action: {
    marginTop: spacing.xs,
  },
  linkButton: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  link: {
    color: colors.primaryText,
    fontFamily: fonts.mono,
    ...typeScale.label,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
