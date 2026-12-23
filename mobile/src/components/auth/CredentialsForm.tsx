import { StyleSheet, Text, View } from 'react-native';

import {
  borderWidths,
  colors,
  fonts,
  radii,
  spacing,
  typeScale,
} from '../../constants/theme';
import { Button } from '../ui/Button';

type CredentialsFormProps = {
  onGooglePress: () => void;
  busy: boolean;
};

function GoogleStamp() {
  return (
    <View style={styles.googleBadge} accessible={false}>
      <Text style={styles.googleGlyph}>G</Text>
    </View>
  );
}

export function CredentialsForm({ onGooglePress, busy }: CredentialsFormProps) {
  return (
    <View style={styles.container}>
      <Button
        label="Continue with Google"
        variant="ink"
        fullWidth
        leading={<GoogleStamp />}
        onPress={onGooglePress}
        loading={busy}
        disabled={busy}
      />

      <View style={styles.noteRow}>
        <View style={styles.noteDot} />
        <Text style={styles.note}>
          Sign in with your Google account to unlock your private rolls.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  googleBadge: {
    width: 24,
    height: 24,
    borderRadius: radii.xs,
    backgroundColor: colors.surface,
    borderWidth: borderWidths.hairline,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleGlyph: {
    color: colors.primary,
    fontFamily: fonts.serif,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 18,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: borderWidths.hairline,
    borderTopColor: colors.rule,
  },
  noteDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  note: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.sans,
    ...typeScale.bodySmall,
  },
});
