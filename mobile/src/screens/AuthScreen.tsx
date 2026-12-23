import { useAuth } from '@clerk/expo';
import { Redirect } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CredentialsForm } from '../components/auth/CredentialsForm';
import {
  ContactSheetCollage,
  FilmStrip,
  HardShadowFrame,
  RuledLabel,
  StampBadge,
  VaultMark,
} from '../components/ui/PrintElements';
import { StateView } from '../components/ui/StateView';
import {
  borderWidths,
  colors,
  fonts,
  spacing,
  typeScale,
} from '../constants/theme';
import { useAuthFlow } from '../hooks/useAuthFlow';
import { useResponsive } from '../hooks/useResponsive';

function EditorialSpecs({ inverted = false }: { inverted?: boolean }) {
  const labelColor = inverted ? colors.filmMuted : colors.textSubtle;
  const valueColor = inverted ? colors.filmText : colors.ink;
  const ruleColor = inverted ? colors.filmEdge : colors.rule;

  const specs = [
    { key: 'FORMAT', value: 'PRIVATE ROLLS' },
    { key: 'ACCESS', value: 'INVITE ONLY' },
    { key: 'SYNC', value: 'LIVE SHUTTER' },
  ];

  return (
    <View style={[styles.specStrip, { borderColor: ruleColor }]}>
      {specs.map((item, idx) => (
        <View
          key={item.key}
          style={[
            styles.specCell,
            idx > 0 && { borderLeftWidth: borderWidths.hairline, borderLeftColor: ruleColor },
          ]}
        >
          <Text style={[styles.specKey, { color: labelColor }]}>{item.key}</Text>
          <Text style={[styles.specValue, { color: valueColor }]} numberOfLines={1}>
            {item.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function AuthScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const auth = useAuthFlow();
  const {
    isWide,
    isCompactSplit,
    isCompact,
    isPhone,
    isShortHeight,
    gutter,
    sectionGap,
    displaySize,
    displayLineHeight,
    narrowCardMaxWidth,
  } = useResponsive();

  if (isLoaded && isSignedIn) {
    return <Redirect href="/camera" />;
  }

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
        <StateView loading message="Opening your darkroom…" />
      </SafeAreaView>
    );
  }

  const signInCard = (
    <View style={[styles.cardWrap, { maxWidth: narrowCardMaxWidth }]}>
      <HardShadowFrame offset={isCompact ? 4 : 6} backgroundColor={colors.surface}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardHeaderCode}>PASS 01 · ENTRY</Text>
          <StampBadge label="Clerk auth" tone="accent" />
        </View>

        <View style={[styles.cardBody, (isCompact || isCompactSplit) && styles.cardBodyCompact]}>
          <View style={styles.cardTitleBlock}>
            <Text style={[styles.cardHeading, (isCompact || isCompactSplit) && styles.cardHeadingCompact]}>
              Step into the vault
            </Text>
            <Text style={styles.cardSubheading}>
              Use your Google account to access shared albums and private rolls.
            </Text>
          </View>

          <CredentialsForm
            onGooglePress={() => void auth.handleGoogle()}
            busy={auth.busy}
          />

          <View style={styles.cameraLockRow}>
            <StampBadge label="Camera locked" tone="neutral" dot />
            <Text style={styles.cameraLockText}>
              Sign in to enable the camera.
            </Text>
          </View>

          {auth.error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorCode}>ERROR</Text>
              <Text style={styles.errorText}>{auth.error}</Text>
            </View>
          ) : null}
        </View>
      </HardShadowFrame>

      <Text style={styles.footer}>
        SV-400 · ENCRYPTED SESSION · POWERED BY CLERK
      </Text>
    </View>
  );

  // Wide displays (landscape phones, landscape tablets, unfolded foldables, desktop web):
  // dramatic asymmetric split between a darkroom contact-sheet poster and warm paper entry desk.
  if (isWide) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
        <View style={styles.splitRoot}>
          {/* Left Darkroom Contact-Sheet Poster */}
          <View style={styles.splitPoster}>
            <FilmStrip
              compact={isCompactSplit}
              code={
                isCompactSplit
                  ? 'SV-400 · PRIVATE ARCHIVE'
                  : 'SOCIALVAULT · ISSUE 01 · 35MM ARCHIVE'
              }
            />

            <ScrollView
              contentContainerStyle={[
                styles.posterInner,
                isCompactSplit && styles.posterInnerCompact,
                { paddingHorizontal: gutter, gap: isCompactSplit ? spacing.md : sectionGap + 4 },
              ]}
            >
              <View style={styles.mastheadRow}>
                <View style={styles.wordmarkRow}>
                  <VaultMark size={isCompactSplit ? 32 : 38} inverted />
                  <View>
                    <Text style={[styles.wordmark, { color: colors.filmText }]}>
                      SOCIALVAULT
                    </Text>
                    <Text style={[styles.wordmarkSub, { color: colors.filmMuted }]}>
                      PRIVATE PHOTO ARCHIVE
                    </Text>
                  </View>
                </View>
                {!isCompactSplit ? <StampBadge label="Est. 2026" tone="film" dot /> : null}
              </View>

              <View style={[styles.posterHero, isCompactSplit && styles.posterHeroCompact]}>
                <RuledLabel index="00" label="Collaborative darkroom" inverted />
                <Text
                  style={[
                    styles.heroTitle,
                    {
                      color: colors.filmText,
                      fontSize: displaySize,
                      lineHeight: displayLineHeight,
                    },
                  ]}
                >
                  Private rolls for the people who were actually there.
                </Text>
                <Text style={[styles.posterLead, isCompactSplit && styles.posterLeadCompact]}>
                  Collect trips, nights out, and candid contact sheets in real time—with no
                  algorithms, no public feeds, and no strangers.
                </Text>
              </View>

              {!isCompactSplit ? <ContactSheetCollage variant="film" /> : null}

              <EditorialSpecs inverted />
            </ScrollView>
          </View>

          {/* Right Warm Cotton-Rag Entry Desk */}
          <KeyboardAvoidingView
            style={styles.splitDesk}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              contentContainerStyle={[
                styles.deskScroll,
                {
                  paddingHorizontal: gutter,
                  paddingVertical: isCompactSplit ? spacing.sm + 2 : spacing.xxxl,
                  gap: isCompactSplit ? spacing.sm : spacing.xl,
                },
              ]}
              keyboardShouldPersistTaps="handled"
            >
              <RuledLabel
                index="01"
                label="Member access"
                style={{ width: '100%', maxWidth: narrowCardMaxWidth }}
              />

              {signInCard}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
    );
  }

  // Compact phones, standard phones, portrait tablets:
  // single fluid vertical editorial stack with responsive gutters.
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
      <FilmStrip
        compact={isCompact || isPhone || isShortHeight}
        code={isCompact ? 'SV-400 · ARCHIVE' : 'SV-400 · PRIVATE ARCHIVE'}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.mobileScroll,
            {
              paddingHorizontal: gutter,
              paddingTop: isShortHeight ? spacing.md : isPhone ? spacing.md + 2 : spacing.xl,
              paddingBottom: isShortHeight ? spacing.lg : spacing.xl,
              gap: sectionGap,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Editorial masthead */}
          <View style={styles.mastheadRow}>
            <View style={styles.wordmarkRow}>
              <VaultMark size={isCompact ? 34 : 40} />
              <View>
                <Text style={[styles.wordmark, isCompact && styles.wordmarkCompact]}>
                  SOCIALVAULT
                </Text>
                <Text style={styles.wordmarkSub}>PRIVATE PHOTO ARCHIVE</Text>
              </View>
            </View>
            {!isCompact ? <StampBadge label="Roll 01" tone="neutral" dot /> : null}
          </View>

          {/* Headline block */}
          <View style={styles.mobileHero}>
            <RuledLabel index="01" label="Shared contact sheets" />
            <Text
              style={[
                styles.heroTitle,
                { fontSize: displaySize, lineHeight: displayLineHeight },
              ]}
            >
              Private rolls for the people who were actually there.
            </Text>
            {!isShortHeight && !isPhone ? (
              <Text style={styles.mobileLead}>
                Shared albums and live moments without the noise of a public feed.
              </Text>
            ) : null}
          </View>

          {/* Hide decorative collage on ultra-short panes so auth card stays above fold */}
          {!isShortHeight ? (
            <ContactSheetCollage variant="paper" compact={isCompact || isPhone} />
          ) : null}

          {signInCard}

          {!isCompact && !isShortHeight ? <EditorialSpecs /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },

  /* Split wide layout */
  splitRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  splitPoster: {
    flex: 1.15,
    backgroundColor: colors.film,
    borderRightWidth: borderWidths.heavy,
    borderRightColor: colors.ink,
  },
  posterInner: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  posterInnerCompact: {
    paddingVertical: spacing.lg,
  },
  posterHero: {
    gap: spacing.md,
    maxWidth: 560,
  },
  posterHeroCompact: {
    gap: spacing.sm,
  },
  posterLead: {
    color: colors.filmMuted,
    fontFamily: fonts.sans,
    fontSize: 16,
    lineHeight: 24,
    maxWidth: 480,
  },
  posterLeadCompact: {
    fontSize: 13,
    lineHeight: 19,
  },
  splitDesk: {
    flex: 0.95,
    backgroundColor: colors.background,
  },
  deskScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xl,
  },

  /* Stacked layout */
  mobileScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 560,
  },
  mastheadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flexShrink: 1,
  },
  wordmark: {
    color: colors.ink,
    fontFamily: fonts.mono,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  wordmarkCompact: {
    fontSize: 13,
    letterSpacing: 1.2,
  },
  wordmarkSub: {
    color: colors.textSubtle,
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 1.2,
    marginTop: 1,
  },
  mobileHero: {
    gap: spacing.sm + 2,
  },
  heroTitle: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  mobileLead: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    ...typeScale.body,
    maxWidth: 460,
  },

  /* Auth pass card */
  cardWrap: {
    width: '100%',
    alignSelf: 'center',
    gap: spacing.md,
  },
  cardHeader: {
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
  cardHeaderCode: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  cardBody: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  cardBodyCompact: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitleBlock: {
    gap: 6,
  },
  cardHeading: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '700',
  },
  cardHeadingCompact: {
    fontSize: 22,
    lineHeight: 26,
  },
  cardSubheading: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    ...typeScale.bodySmall,
  },
  cameraLockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: borderWidths.hairline,
    borderTopColor: colors.rule,
  },
  cameraLockText: {
    color: colors.textSubtle,
    fontFamily: fonts.sans,
    ...typeScale.caption,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderWidth: borderWidths.ink,
    borderColor: colors.dangerBorder,
    padding: spacing.md,
    gap: 4,
  },
  errorCode: {
    color: colors.dangerText,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  errorText: {
    color: colors.dangerText,
    fontFamily: fonts.sans,
    ...typeScale.bodySmall,
    fontWeight: '500',
  },
  footer: {
    color: colors.textSubtle,
    fontFamily: fonts.mono,
    ...typeScale.micro,
    textAlign: 'center',
  },

  /* Bottom spec ticker */
  specStrip: {
    flexDirection: 'row',
    borderTopWidth: borderWidths.hairline,
    borderBottomWidth: borderWidths.hairline,
  },
  specCell: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    gap: 2,
  },
  specKey: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
  specValue: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.7,
    fontWeight: '700',
  },
});
