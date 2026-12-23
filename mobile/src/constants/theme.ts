import { Platform } from 'react-native';

/**
 * SocialVault — Archival Contact Sheet design tokens.
 * Inspired by 35mm darkroom contact sheets, cotton-rag photo prints,
 * rangefinder viewfinders, and international vermilion archival stamps.
 */
export const colors = {
  // Paper & print surfaces
  background: '#F4EFE6',
  surface: '#FAF7F2',
  surfaceAlt: '#EBE4D6',
  surfaceSunken: '#E2D9C8',

  // Darkroom / 35mm film contrast band
  film: '#1B1916',
  filmSurface: '#26231F',
  filmEdge: '#3A352E',
  filmText: '#F4EFE6',
  filmMuted: '#B8B0A2',

  // Structural ink & rules
  ink: '#161412',
  inkSoft: '#2E2A24',
  rule: '#CFC5B4',
  ruleDark: '#B3A792',

  // Primary accent — rangefinder shutter vermilion
  primary: '#C7341B',
  primaryPressed: '#A12611',
  primarySoft: '#F8DFD8',
  primaryText: '#9C2511',

  // Secondary editorial accents
  amber: '#9E6814',
  amberSoft: '#F3E6C8',
  pine: '#1F5C49',
  pineSoft: '#DCEAE4',

  // Text hierarchy (high contrast on warm paper)
  text: '#161412',
  textSecondary: '#3E3932',
  textMuted: '#5C5449',
  textSubtle: '#70685B',
  textOnAccent: '#FAF7F2',

  // Semantic feedback
  dangerBg: '#FCE8E4',
  dangerBorder: '#C7341B',
  dangerText: '#9C2511',
} as const;

export const fonts = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, "Times New Roman", serif',
    default: 'serif',
  }),
  mono: Platform.select({
    ios: 'Courier New',
    android: 'monospace',
    web: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    default: 'monospace',
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    web: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    default: 'sans-serif',
  }),
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  xxl: 32,
  xxxl: 44,
} as const;

export const radii = {
  none: 0,
  xs: 2,
  sm: 3,
  md: 4,
  pill: 999,
} as const;

export const borderWidths = {
  hairline: 1,
  ink: 1.5,
  heavy: 2,
} as const;

export const breakpoints = {
  compact: 360,
  phone: 600,
  tablet: 860,
  desktop: 1120,
} as const;

export const typeScale = {
  micro: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.3,
  },
  label: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.2,
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  bodySmall: {
    fontSize: 13,
    lineHeight: 19,
  },
} as const;
