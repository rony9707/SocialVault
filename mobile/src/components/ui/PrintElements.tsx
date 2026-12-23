import { useState, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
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

/* -------------------------------------------------------------------------- */
/* Internal shared viewfinder corner L-brackets                               */
/* -------------------------------------------------------------------------- */

function CornerTicks({
  size,
  inset,
  color,
}: {
  size: number;
  inset: number;
  color: string;
}) {
  const shared = { width: size, height: size, borderColor: color };
  return (
    <>
      <View pointerEvents="none" style={[styles.markCorner, styles.cornerTL, { top: inset, left: inset }, shared]} />
      <View pointerEvents="none" style={[styles.markCorner, styles.cornerTR, { top: inset, right: inset }, shared]} />
      <View pointerEvents="none" style={[styles.markCorner, styles.cornerBL, { bottom: inset, left: inset }, shared]} />
      <View pointerEvents="none" style={[styles.markCorner, styles.cornerBR, { bottom: inset, right: inset }, shared]} />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* VaultMark — Rangefinder aperture & crop-bracket brand mark                 */
/* -------------------------------------------------------------------------- */

type VaultMarkProps = {
  size?: number;
  inverted?: boolean;
};

export function VaultMark({ size = 40, inverted = false }: VaultMarkProps) {
  const stroke = inverted ? colors.filmText : colors.ink;
  const bg = inverted ? colors.filmSurface : colors.surface;
  const inner = Math.round(size * 0.42);
  const core = Math.max(6, Math.round(size * 0.16));

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="SocialVault emblem"
      style={[
        styles.markBase,
        {
          width: size,
          height: size,
          backgroundColor: bg,
          borderColor: stroke,
        },
      ]}
    >
      <CornerTicks size={Math.round(size * 0.22)} inset={Math.round(size * 0.13)} color={stroke} />

      {/* Shutter lens ring + vermilion release dot */}
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          borderWidth: borderWidths.ink,
          borderColor: stroke,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: core,
            height: core,
            borderRadius: core / 2,
            backgroundColor: colors.primary,
          }}
        />
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* FilmStrip — Responsive 35mm perforated contact-sheet rail                  */
/* -------------------------------------------------------------------------- */

type FilmStripProps = {
  code?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function FilmStrip({
  code = 'SV-400 · PRIVATE ARCHIVE',
  compact = false,
  style,
}: FilmStripProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth !== measuredWidth) {
      setMeasuredWidth(nextWidth);
    }
  };

  // Clamp measuredWidth to live windowWidth so viewport shrinks update immediately
  // even before a deferred layout callback fires.
  const effectiveWidth =
    measuredWidth > 0 ? Math.min(measuredWidth, windowWidth) : windowWidth;

  const holeWidth = compact ? 10 : 13;
  const holeHeight = compact ? 6 : 8;
  const holePitch = compact ? 22 : 28;
  const sprocketCount = effectiveWidth > 0 ? Math.ceil(effectiveWidth / holePitch) + 1 : 18;

  const frameLabels = ['01A', '02A', '03A', '04A', '05A', '06A'];
  const visibleFrameCount = effectiveWidth > 700 ? 6 : effectiveWidth > 460 ? 4 : 2;

  return (
    <View style={[styles.filmStrip, compact && styles.filmStripCompact, style]} onLayout={handleLayout}>
      {/* Sprocket perforations row */}
      <View style={styles.sprocketRow}>
        {Array.from({ length: sprocketCount }).map((_, index) => (
          <View
            key={index}
            style={[
              styles.sprocket,
              {
                width: holeWidth,
                height: holeHeight,
                marginRight: holePitch - holeWidth,
              },
            ]}
          />
        ))}
      </View>

      {/* Edge-printed film stock code */}
      <View style={styles.filmMetaRow}>
        <Text style={styles.filmCode} numberOfLines={1}>
          {code}
        </Text>
        <View style={styles.filmFrames}>
          {frameLabels.slice(0, visibleFrameCount).map((label) => (
            <Text key={label} style={styles.filmFrameLabel}>
              ▸ {label}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* CropBrackets — Optical viewfinder L-brackets framing a subject             */
/* -------------------------------------------------------------------------- */

type CropBracketsProps = {
  children: ReactNode;
  color?: string;
  size?: number;
  inset?: number;
  style?: StyleProp<ViewStyle>;
};

export function CropBrackets({
  children,
  color = colors.ink,
  size = 12,
  inset = 0,
  style,
}: CropBracketsProps) {
  return (
    <View style={[styles.cropContainer, { padding: inset + 6 }, style]}>
      <CornerTicks size={size} inset={inset} color={color} />
      {children}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* StampBadge — Uppercase monospace archival stamp                            */
/* -------------------------------------------------------------------------- */

type StampTone = 'neutral' | 'accent' | 'pine' | 'amber' | 'film';

type StampBadgeProps = {
  label: string;
  tone?: StampTone;
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
};

const stampStylesByTone: Record<
  StampTone,
  { bg: string; border: string; text: string; dot: string }
> = {
  neutral: {
    bg: colors.surfaceAlt,
    border: colors.ink,
    text: colors.ink,
    dot: colors.ink,
  },
  accent: {
    bg: colors.primarySoft,
    border: colors.primary,
    text: colors.primaryText,
    dot: colors.primary,
  },
  pine: {
    bg: colors.pineSoft,
    border: colors.pine,
    text: colors.pine,
    dot: colors.pine,
  },
  amber: {
    bg: colors.amberSoft,
    border: colors.amber,
    text: colors.amber,
    dot: colors.amber,
  },
  film: {
    bg: colors.filmSurface,
    border: colors.filmEdge,
    text: colors.filmText,
    dot: colors.primary,
  },
};

export function StampBadge({ label, tone = 'neutral', dot = false, style }: StampBadgeProps) {
  const palette = stampStylesByTone[tone];
  return (
    <View
      style={[
        styles.stamp,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      {dot ? <View style={[styles.stampDot, { backgroundColor: palette.dot }]} /> : null}
      <Text style={[styles.stampText, { color: palette.text }]} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* HardShadowFrame — Offset ink shadow wrapper (works identically everywhere) */
/* -------------------------------------------------------------------------- */

type HardShadowFrameProps = {
  children: ReactNode;
  offset?: number;
  shadowColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

export function HardShadowFrame({
  children,
  offset = 5,
  shadowColor = colors.ink,
  backgroundColor = colors.surface,
  borderColor = colors.ink,
  style,
  contentStyle,
}: HardShadowFrameProps) {
  return (
    <View style={[styles.shadowOuter, { paddingRight: offset, paddingBottom: offset }, style]}>
      <View
        pointerEvents="none"
        style={[
          styles.shadowBacking,
          {
            top: offset,
            left: offset,
            backgroundColor: shadowColor,
          },
        ]}
      />
      <View
        style={[
          styles.shadowFace,
          {
            backgroundColor,
            borderColor,
          },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* RuledLabel — Hairline editorial index header                               */
/* -------------------------------------------------------------------------- */

type RuledLabelProps = {
  index: string;
  label: string;
  inverted?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function RuledLabel({ index, label, inverted = false, style }: RuledLabelProps) {
  const textColor = inverted ? colors.filmMuted : colors.textSubtle;
  const lineColor = inverted ? colors.filmEdge : colors.rule;
  return (
    <View style={[styles.ruledRow, style]}>
      <Text style={[styles.ruledIndex, { color: inverted ? colors.primary : colors.primaryText }]}>
        {index}
      </Text>
      <Text style={[styles.ruledText, { color: textColor }]} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
      <View style={[styles.ruledLine, { backgroundColor: lineColor }]} />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* ContactSheetCollage — Pure-View analog photo-frame artwork                 */
/* -------------------------------------------------------------------------- */

type ContactSheetCollageProps = {
  variant?: 'film' | 'paper';
  compact?: boolean;
};

export function ContactSheetCollage({
  variant = 'paper',
  compact = false,
}: ContactSheetCollageProps) {
  const isFilm = variant === 'film';
  const frameBg = isFilm ? '#F0EAE0' : colors.surface;
  const frameBorder = isFilm ? '#0D0C0A' : colors.ink;
  const metaColor = isFilm ? colors.inkSoft : colors.textSubtle;

  return (
    <View style={[styles.collageRow, compact && styles.collageRowCompact]}>
      {/* Frame 01 — Sun & horizon study */}
      <View
        style={[
          styles.contactFrame,
          {
            backgroundColor: frameBg,
            borderColor: frameBorder,
            transform: [{ rotate: '-2.5deg' }],
          },
        ]}
      >
        <View style={[styles.photoWell, compact && styles.photoWellCompact, { backgroundColor: '#1E3438' }]}>
          <View style={styles.studySun} />
          <View style={styles.studyRidgeBack} />
          <View style={styles.studyRidgeFront} />
          <View style={styles.studyHorizonBand} />
        </View>
        <View style={styles.frameCaption}>
          <Text style={[styles.frameNumber, { color: colors.primary }]}>04A</Text>
          <Text style={[styles.frameSpec, { color: metaColor }]}>F/2.8</Text>
        </View>
      </View>

      {/* Frame 02 — Vermilion darkroom arch study */}
      <View
        style={[
          styles.contactFrame,
          styles.contactFrameCenter,
          {
            backgroundColor: frameBg,
            borderColor: frameBorder,
            transform: [{ rotate: '1.2deg' }],
          },
        ]}
      >
        <View style={[styles.photoWell, compact && styles.photoWellCompact, { backgroundColor: '#C7341B' }]}>
          <View style={styles.studyArchOuter}>
            <View style={styles.studyArchInner} />
          </View>
          <View style={styles.studyStripBar} />
        </View>
        <View style={styles.frameCaption}>
          <Text style={[styles.frameNumber, { color: colors.primary }]}>05A</Text>
          <Text style={[styles.frameSpec, { color: metaColor }]}>ISO 400</Text>
        </View>
      </View>

      {/* Frame 03 — Warm ochre window light study */}
      <View
        style={[
          styles.contactFrame,
          {
            backgroundColor: frameBg,
            borderColor: frameBorder,
            transform: [{ rotate: '3.2deg' }],
          },
        ]}
      >
        <View style={[styles.photoWell, compact && styles.photoWellCompact, { backgroundColor: '#E8D6B5' }]}>
          <View style={styles.studyGridRow}>
            <View style={[styles.studyPane, { backgroundColor: '#161412' }]} />
            <View style={[styles.studyPane, { backgroundColor: '#2E594A' }]} />
          </View>
          <View style={styles.studyDiagonalShadow} />
          <View style={styles.studySunDotSmall} />
        </View>
        <View style={styles.frameCaption}>
          <Text style={[styles.frameNumber, { color: colors.primary }]}>06A</Text>
          <Text style={[styles.frameSpec, { color: metaColor }]}>1/250</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  markBase: {
    borderWidth: borderWidths.heavy,
    borderRadius: radii.xs,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  markCorner: {
    position: 'absolute',
  },
  cornerTL: {
    borderTopWidth: borderWidths.ink,
    borderLeftWidth: borderWidths.ink,
  },
  cornerTR: {
    borderTopWidth: borderWidths.ink,
    borderRightWidth: borderWidths.ink,
  },
  cornerBL: {
    borderBottomWidth: borderWidths.ink,
    borderLeftWidth: borderWidths.ink,
  },
  cornerBR: {
    borderBottomWidth: borderWidths.ink,
    borderRightWidth: borderWidths.ink,
  },

  filmStrip: {
    backgroundColor: colors.film,
    paddingTop: 7,
    paddingBottom: 6,
    borderBottomWidth: borderWidths.heavy,
    borderBottomColor: colors.ink,
    overflow: 'hidden',
    gap: 5,
  },
  filmStripCompact: {
    paddingTop: 5,
    paddingBottom: 5,
    gap: 4,
  },
  sprocketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    overflow: 'hidden',
  },
  sprocket: {
    backgroundColor: colors.background,
    borderRadius: 1.5,
    opacity: 0.92,
  },
  filmMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  filmCode: {
    color: colors.filmMuted,
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 1.4,
    fontWeight: '700',
    flexShrink: 1,
  },
  filmFrames: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
  },
  filmFrameLabel: {
    color: colors.primary,
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.8,
    fontWeight: '700',
  },

  cropContainer: {
    position: 'relative',
  },

  stamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: borderWidths.hairline,
    borderRadius: radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  stampDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stampText: {
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },

  shadowOuter: {
    position: 'relative',
  },
  shadowBacking: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderRadius: radii.xs,
  },
  shadowFace: {
    borderWidth: borderWidths.heavy,
    borderRadius: radii.xs,
    overflow: 'hidden',
  },

  ruledRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ruledIndex: {
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.label,
  },
  ruledText: {
    fontFamily: fonts.mono,
    fontWeight: '600',
    ...typeScale.label,
    flexShrink: 1,
  },
  ruledLine: {
    flex: 1,
    height: borderWidths.hairline,
    minWidth: 16,
  },

  collageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  collageRowCompact: {
    gap: 6,
  },
  contactFrame: {
    flex: 1,
    maxWidth: 152,
    borderWidth: borderWidths.heavy,
    borderRadius: radii.xs,
    padding: 5,
    paddingBottom: 6,
    gap: 5,
  },
  contactFrameCenter: {
    marginTop: -10,
    zIndex: 2,
  },
  photoWell: {
    aspectRatio: 1,
    width: '100%',
    borderRadius: 1,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(22, 20, 18, 0.25)',
  },
  photoWellCompact: {
    aspectRatio: 1.15,
  },
  frameCaption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  frameNumber: {
    fontFamily: fonts.mono,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  frameSpec: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.5,
  },

  /* Pure-View photographic study geometry */
  studySun: {
    position: 'absolute',
    top: '18%',
    right: '18%',
    width: '34%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: '#F3B64B',
  },
  studyRidgeBack: {
    position: 'absolute',
    left: '-18%',
    bottom: '12%',
    width: '90%',
    height: '58%',
    backgroundColor: '#3A5E5B',
    transform: [{ rotate: '28deg' }],
  },
  studyRidgeFront: {
    position: 'absolute',
    right: '-24%',
    bottom: '-10%',
    width: '95%',
    height: '58%',
    backgroundColor: '#161412',
    transform: [{ rotate: '-20deg' }],
  },
  studyHorizonBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '18%',
    backgroundColor: '#E8DAC2',
  },

  studyArchOuter: {
    position: 'absolute',
    left: '16%',
    right: '16%',
    bottom: 0,
    top: '22%',
    backgroundColor: '#F4EFE6',
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: '18%',
  },
  studyArchInner: {
    width: '54%',
    height: '76%',
    backgroundColor: '#1B1916',
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
  },
  studyStripBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '12%',
    height: 3,
    backgroundColor: '#F4EFE6',
    opacity: 0.7,
  },

  studyGridRow: {
    position: 'absolute',
    top: '12%',
    left: '12%',
    right: '12%',
    bottom: '28%',
    flexDirection: 'row',
    gap: 4,
  },
  studyPane: {
    flex: 1,
    height: '100%',
  },
  studyDiagonalShadow: {
    position: 'absolute',
    left: '-10%',
    right: '-10%',
    bottom: '-12%',
    height: '44%',
    backgroundColor: '#C7341B',
    transform: [{ rotate: '-10deg' }],
  },
  studySunDotSmall: {
    position: 'absolute',
    bottom: '16%',
    right: '16%',
    width: '18%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: '#FAF7F2',
  },
});
