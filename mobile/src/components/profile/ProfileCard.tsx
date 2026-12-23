import { Image, StyleSheet, Text, View } from 'react-native';

import {
  borderWidths,
  colors,
  fonts,
  radii,
  spacing,
  typeScale,
} from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import type { Profile } from '../../types/auth';
import { formatDate, getInitials } from '../../utils/format';
import {
  CropBrackets,
  HardShadowFrame,
  RuledLabel,
  StampBadge,
} from '../ui/PrintElements';

type ProfileCardProps = {
  profile: Profile;
};

type MetadataRowProps = {
  label: string;
  value: string;
  stack: boolean;
};

function MetadataRow({ label, value, stack }: MetadataRowProps) {
  return (
    <View style={[styles.row, stack && styles.rowStacked]}>
      <Text style={styles.rowLabel}>{label.toUpperCase()}</Text>
      <Text
        style={[styles.rowValue, stack && styles.rowValueStacked]}
        numberOfLines={stack ? undefined : 1}
        ellipsizeMode="middle"
      >
        {value}
      </Text>
    </View>
  );
}

export function ProfileCard({ profile }: ProfileCardProps) {
  const { isCompact, stackMetadata } = useResponsive();
  const avatarSize = isCompact ? 62 : 76;

  return (
    <HardShadowFrame offset={isCompact ? 4 : 6} backgroundColor={colors.surface}>
      {/* Top dossier header strip */}
      <View style={[styles.topStrip, isCompact && styles.topStripCompact]}>
        <Text style={styles.stripCode} numberOfLines={1}>
          MEMBER DOSSIER · ROLL 01
        </Text>
        <StampBadge label="Verified" tone="pine" dot />
      </View>

      <View style={[styles.body, isCompact && styles.bodyCompact]}>
        {/* Portrait framed with optical viewfinder crop brackets */}
        <View style={[styles.avatarSection, stackMetadata && styles.avatarSectionStacked]}>
          <CropBrackets color={colors.ink} size={11} inset={0}>
            {profile.imageUrl ? (
              <Image
                source={{ uri: profile.imageUrl }}
                resizeMode="cover"
                style={[styles.avatar, { width: avatarSize, height: avatarSize }]}
                accessibilityLabel={profile.fullName || 'Profile photo'}
              />
            ) : (
              <View
                style={[
                  styles.avatar,
                  styles.avatarFallback,
                  { width: avatarSize, height: avatarSize },
                ]}
              >
                <Text style={[styles.avatarText, isCompact && styles.avatarTextCompact]}>
                  {getInitials(profile.fullName)}
                </Text>
              </View>
            )}
          </CropBrackets>

          <View style={[styles.nameBlock, stackMetadata && styles.nameBlockStacked]}>
            <Text style={styles.roleTag}>ARCHIVE HOLDER</Text>
            <Text style={[styles.name, isCompact && styles.nameCompact]}>
              {profile.fullName || 'SocialVault member'}
            </Text>
            <Text style={styles.email} selectable>
              {profile.primaryEmailAddress?.emailAddress ?? 'No email address'}
            </Text>
          </View>
        </View>

        <RuledLabel index="01" label="Account ledger" />

        {/* Archival metadata rows */}
        <View style={styles.ledger}>
          <MetadataRow
            label="Account created"
            value={formatDate(profile.createdAt, false)}
            stack={stackMetadata}
          />
          <View style={styles.hairline} />
          <MetadataRow
            label="Last login"
            value={formatDate(profile.lastLogin, true)}
            stack={stackMetadata}
          />
        </View>

        {/* Copyable archival ID well */}
        <View style={styles.idWell}>
          <Text style={styles.idLabel}>VAULT USER ID</Text>
          <Text style={styles.idValue} selectable>
            {profile.clerkId}
          </Text>
        </View>
      </View>
    </HardShadowFrame>
  );
}

const styles = StyleSheet.create({
  topStrip: {
    backgroundColor: colors.surfaceAlt,
    borderBottomWidth: borderWidths.heavy,
    borderBottomColor: colors.ink,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  topStripCompact: {
    paddingHorizontal: spacing.md,
  },
  stripCode: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
    flexShrink: 1,
  },
  body: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  bodyCompact: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  avatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  avatarSectionStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  avatar: {
    borderRadius: radii.xs,
    borderWidth: borderWidths.ink,
    borderColor: colors.ink,
    backgroundColor: colors.surfaceSunken,
  },
  avatarFallback: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.textOnAccent,
    fontFamily: fonts.serif,
    fontSize: 28,
    fontWeight: '700',
  },
  avatarTextCompact: {
    fontSize: 23,
  },
  nameBlock: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  nameBlockStacked: {
    width: '100%',
  },
  roleTag: {
    color: colors.primaryText,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
  },
  nameCompact: {
    fontSize: 21,
    lineHeight: 25,
  },
  email: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    ...typeScale.bodySmall,
  },
  ledger: {
    borderTopWidth: borderWidths.ink,
    borderBottomWidth: borderWidths.ink,
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  hairline: {
    height: borderWidths.hairline,
    backgroundColor: colors.rule,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  rowLabel: {
    color: colors.textSubtle,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
    flexShrink: 0,
  },
  rowValue: {
    color: colors.text,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  rowValueStacked: {
    textAlign: 'left',
  },
  idWell: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: borderWidths.hairline,
    borderColor: colors.ruleDark,
    borderRadius: radii.xs,
    padding: spacing.md,
    gap: 4,
  },
  idLabel: {
    color: colors.textSubtle,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  idValue: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 17,
  },
});
