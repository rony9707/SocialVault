import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileCard } from '../components/profile/ProfileCard';
import { Button } from '../components/ui/Button';
import {
  FilmStrip,
  RuledLabel,
  StampBadge,
  VaultMark,
} from '../components/ui/PrintElements';
import { StateView } from '../components/ui/StateView';
import {
  borderWidths,
  colors,
  fonts,
  radii,
  spacing,
  typeScale,
} from '../constants/theme';
import { useProfile } from '../hooks/useProfile';
import { useResponsive } from '../hooks/useResponsive';

const UPCOMING_ROLLS = [
  {
    frame: '02A',
    title: 'Private Groups',
    description: 'Invite-only circles with their own shared camera rolls and roles.',
    swatch: '#1F5C49',
    tag: 'Planned',
  },
  {
    frame: '03A',
    title: 'Live Contact Sheets',
    description: 'New photos arrive in real time as friends upload from the moment.',
    swatch: '#C7341B',
    tag: 'Planned',
  },
  {
    frame: '04A',
    title: 'High-Res Prints',
    description: 'Original quality storage without heavy social-feed compression.',
    swatch: '#9E6814',
    tag: 'Planned',
  },
] as const;

export function ProfileScreen() {
  const {
    isLoaded,
    isSignedIn,
    status,
    profile,
    error,
    loggingOut,
    retry,
    handleLogout,
  } = useProfile();

  const {
    isCompact,
    isPhone,
    isSplitProfile,
    gutter,
    sectionGap,
    headingSize,
    headingLineHeight,
    contentMaxWidth,
  } = useResponsive();
  const insets = useSafeAreaInsets();

  if (isLoaded && !isSignedIn) {
    return <Redirect href="/" />;
  }

  if (!isLoaded || status === 'loading') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
        <StateView loading message="Developing your member dossier…" />
      </SafeAreaView>
    );
  }

  if (status === 'error' || !profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
        <StateView
          title="Could not load dossier"
          message={error || 'Unable to load your profile.'}
          actionLabel="Try again"
          onAction={retry}
          secondaryLabel="Sign out"
          onSecondary={() => void handleLogout()}
          secondaryDisabled={loggingOut}
        />
      </SafeAreaView>
    );
  }

  const firstName = profile.fullName?.trim().split(/\s+/)[0] || '';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'right', 'left']}>
      {/* Sticky editorial masthead */}
      <View style={[styles.headerBar, { paddingHorizontal: gutter }]}>
        <View style={[styles.headerInner, { maxWidth: contentMaxWidth }]}>
          <View style={styles.brandRow}>
            <VaultMark size={isCompact ? 30 : 34} />
            <View style={styles.brandText}>
              <Text style={[styles.brand, isCompact && styles.brandCompact]} numberOfLines={1}>
                SOCIALVAULT
              </Text>
              {!isCompact ? (
                <Text style={styles.brandSub}>MEMBER DESK</Text>
              ) : null}
            </View>
          </View>

          <Button
            label="Sign out"
            variant="danger"
            size="sm"
            onPress={() => void handleLogout()}
            loading={loggingOut}
          />
        </View>
      </View>

      <FilmStrip
        compact
        code={
          isCompact
            ? 'SV-400 · SIGNED IN'
            : isPhone
              ? 'SV-400 · SESSION ACTIVE'
              : 'SV-400 · SESSION ACTIVE · PRIVATE ARCHIVE'
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingHorizontal: gutter,
            paddingTop: sectionGap,
            paddingBottom: insets.bottom + spacing.xxxl + 76,
          },
        ]}
      >
        <View style={[styles.container, { maxWidth: contentMaxWidth, gap: sectionGap }]}>
          {/* Editorial page intro */}
          <View style={styles.intro}>
            <RuledLabel index="00" label="Active session" />
            <Text
              style={[
                styles.heading,
                { fontSize: headingSize, lineHeight: headingLineHeight },
              ]}
            >
              {firstName ? `Welcome back, ${firstName}.` : 'Your member dossier.'}
            </Text>
            <Text style={styles.introSub}>
              You are signed in to SocialVault. Your archive credentials are listed below.
            </Text>
          </View>

          {/* Responsive main content: stacked on phones, asymmetric two-column on tablets/desktop */}
          <View style={[styles.grid, isSplitProfile && styles.gridSplit, { gap: sectionGap }]}>
            <View style={[isSplitProfile && styles.primaryCol, styles.col]}>
              <ProfileCard profile={profile} />
              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
            </View>

            <View style={[isSplitProfile && styles.secondaryCol, styles.col, { gap: spacing.md }]}>
              <RuledLabel index="02" label="Coming to your vault" />

              <View style={styles.previewList}>
                {UPCOMING_ROLLS.map((item, idx) => (
                  <View
                    key={item.frame}
                    style={[styles.previewTile, idx > 0 && styles.previewTileDivider]}
                  >
                    <View style={[styles.previewSwatch, { backgroundColor: item.swatch }]}>
                      <Text style={styles.previewFrame}>{item.frame}</Text>
                    </View>
                    <View style={styles.previewBody}>
                      <View style={styles.previewTitleRow}>
                        <Text style={styles.previewTitle}>{item.title}</Text>
                        <StampBadge label={item.tag} tone="amber" />
                      </View>
                      <Text style={styles.previewDesc}>{item.description}</Text>
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.colophon}>
                <Text style={styles.colophonText}>
                  SV-400 · More collaborative photo tools are arriving soon.
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Floating center-bottom camera shutter button */}
      <View
        pointerEvents="box-none"
        style={[
          styles.fabContainer,
          {
            bottom: insets.bottom + spacing.lg,
            left: insets.left,
            right: insets.right,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open camera"
          onPress={() => router.push('/camera')}
          style={styles.fabOuter}
        >
          {({ pressed }) => (
            <>
              <View pointerEvents="none" style={styles.fabShadow} />
              <View style={[styles.fabFace, pressed && styles.fabFacePressed]}>
                <View style={styles.cameraIcon}>
                  <View style={styles.cameraBump} />
                  <View style={styles.cameraBody}>
                    <View style={styles.cameraLens}>
                      <View style={styles.cameraCore} />
                    </View>
                  </View>
                </View>
              </View>
            </>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: borderWidths.heavy,
    borderBottomColor: colors.ink,
    paddingVertical: spacing.sm + 2,
  },
  headerInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flexShrink: 1,
  },
  brandText: {
    flexShrink: 1,
  },
  brand: {
    color: colors.ink,
    fontFamily: fonts.mono,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  brandCompact: {
    fontSize: 13,
    letterSpacing: 1.1,
  },
  brandSub: {
    color: colors.textSubtle,
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  scroll: {
    flexGrow: 1,
  },
  container: {
    width: '100%',
    alignSelf: 'center',
  },
  intro: {
    gap: spacing.sm,
  },
  heading: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  introSub: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    ...typeScale.body,
    maxWidth: 560,
  },
  grid: {
    flexDirection: 'column',
  },
  gridSplit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  col: {
    minWidth: 0,
  },
  primaryCol: {
    flex: 1.1,
  },
  secondaryCol: {
    flex: 0.9,
  },
  previewList: {
    borderWidth: borderWidths.heavy,
    borderColor: colors.ink,
    backgroundColor: colors.surface,
    borderRadius: radii.xs,
    overflow: 'hidden',
  },
  previewTile: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  previewTileDivider: {
    borderTopWidth: borderWidths.hairline,
    borderTopColor: colors.rule,
  },
  previewSwatch: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: borderWidths.ink,
    borderRightColor: colors.ink,
    paddingVertical: spacing.md,
  },
  previewFrame: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  previewBody: {
    flex: 1,
    padding: spacing.md,
    gap: 6,
    minWidth: 0,
  },
  previewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  previewTitle: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 17,
    fontWeight: '700',
  },
  previewDesc: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    ...typeScale.bodySmall,
  },
  colophon: {
    borderTopWidth: borderWidths.hairline,
    borderTopColor: colors.ruleDark,
    paddingTop: spacing.sm + 2,
  },
  colophonText: {
    color: colors.textSubtle,
    fontFamily: fonts.mono,
    ...typeScale.micro,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderWidth: borderWidths.ink,
    borderColor: colors.dangerBorder,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  errorText: {
    color: colors.dangerText,
    fontFamily: fonts.sans,
    ...typeScale.bodySmall,
    textAlign: 'center',
  },
  fabContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  fabOuter: {
    position: 'relative',
    width: 64,
    height: 64,
    paddingRight: 3,
    paddingBottom: 3,
  },
  fabShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: 0,
    bottom: 0,
    borderRadius: 999,
    backgroundColor: colors.ink,
  },
  fabFace: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: colors.primary,
    borderWidth: borderWidths.heavy,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabFacePressed: {
    backgroundColor: colors.primaryPressed,
    transform: [{ translateX: 2 }, { translateY: 2 }],
  },
  cameraIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBump: {
    width: 11,
    height: 4,
    backgroundColor: colors.textOnAccent,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    marginBottom: -1,
  },
  cameraBody: {
    width: 28,
    height: 19,
    borderRadius: 3,
    borderWidth: borderWidths.heavy,
    borderColor: colors.textOnAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraLens: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: borderWidths.ink,
    borderColor: colors.textOnAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCore: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textOnAccent,
  },
});
