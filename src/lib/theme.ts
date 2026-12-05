import { Platform } from 'react-native';

/** Idaho Watch Collective brand palette. */
export const brand = {
  softGray: '#e4e8ed',
  sageGreen: '#8b9290',
  slateGray: '#65656b',
  navyBlue: '#28323d',
  mahogany: '#5b3726',
  matteBlack: '#1c1c1c',
};

export const colors = {
  // Surfaces: matte black is the main background.
  bg: brand.matteBlack,
  surface: '#252527',
  line: '#3a3a40',
  // Text
  text: brand.softGray,
  muted: '#a3a7ac',
  label: brand.sageGreen,
  // Primary buttons and selected chips: soft gray with black text.
  primary: brand.softGray,
  onPrimary: brand.matteBlack,
  // Feature panels: vault door, estimate card, event dates
  navy: brand.navyBlue,
  navyDeep: '#1f272f',
  mahogany: brand.mahogany,
  sage: brand.sageGreen,
  slate: brand.slateGray,
  // Vault lining
  quilt: brand.matteBlack,
  quiltLine: '#2c2c31',
  // Brushed steel for the handle, bolts and winder rings
  steel: '#c9cdd2',
  steelLight: '#eef1f4',
  steelDark: '#868b92',
  // Status, tuned for a dark background
  amber: '#e0a64a',
  red: '#ec7468',
  green: '#7cc497',
};

export const fonts = {
  serif: Platform.select({ web: 'Georgia, "Times New Roman", serif', ios: 'Georgia', default: 'serif' }),
  sans: Platform.select({ web: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', default: undefined }),
};

export const space = (n: number) => n * 4;
