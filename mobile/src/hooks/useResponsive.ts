import { useWindowDimensions } from 'react-native';

import { breakpoints } from '../constants/theme';

export function useResponsive() {
  const { width, height, fontScale } = useWindowDimensions();

  const isCompact = width < breakpoints.compact;
  const isPhone = !isCompact && width < breakpoints.phone;
  const isTablet = width >= breakpoints.phone && width < breakpoints.desktop;
  const isDesktop = width >= breakpoints.desktop;
  const isLandscape = width > height;
  const isShortHeight = height < 640;

  // Split two-column layouts kick in on wide tablets, unfolded foldables, desktop web,
  // and short landscape phones (>= 640px wide) so auth fits cleanly above the fold.
  const isCompactSplit = isLandscape && isShortHeight && width >= 640;
  const isWide = width >= breakpoints.tablet || isCompactSplit;
  const isSplitProfile = width >= breakpoints.tablet;

  // Horizontal page gutter scales cleanly across all display classes.
  const gutter = isCompact ? 14 : isCompactSplit ? 20 : isPhone ? 20 : isTablet ? 28 : 40;

  // Vertical rhythm tightens on short/landscape phone windows so nothing feels pushed off-screen.
  const sectionGap = isShortHeight ? 12 : isCompact ? 16 : isPhone ? 16 : isDesktop ? 28 : 22;

  // Display headline size scales smoothly with viewport width and caps for huge monitors.
  const displaySize = isCompactSplit
    ? Math.round(Math.min(Math.max(width * 0.036, 26), 34))
    : Math.round(
        Math.min(Math.max(width * (isWide ? 0.042 : 0.09), isCompact ? 27 : 31), isDesktop ? 56 : 44),
      );
  const displayLineHeight = Math.round(displaySize * 1.07);

  // Page heading size for inner screens.
  const headingSize = isCompact ? 26 : isPhone ? 30 : 36;
  const headingLineHeight = Math.round(headingSize * 1.12);

  // Maximum readable content width on wide displays.
  const contentMaxWidth = isDesktop ? 1160 : isTablet ? 920 : 540;
  const narrowCardMaxWidth = isCompactSplit ? 400 : 440;

  // Large OS accessibility font scales should stack horizontal metadata rows early.
  const stackMetadata = isCompact || fontScale >= 1.25;

  return {
    isCompact,
    isPhone,
    isLandscape,
    isShortHeight,
    isCompactSplit,
    isWide,
    isSplitProfile,
    gutter,
    sectionGap,
    displaySize,
    displayLineHeight,
    headingSize,
    headingLineHeight,
    contentMaxWidth,
    narrowCardMaxWidth,
    stackMetadata,
  };
}
