import { Platform } from 'react-native';

// Placeholder palette until Simmons sends brand colors and fonts.
export const colors = {
  navyDeep: '#0b1530',
  navy: '#14234a',
  quilt: '#1a2d5c',
  quiltLine: '#263d74',
  steel: '#c7ccd4',
  steelDark: '#8d95a3',
  steelLight: '#eef1f5',
  brass: '#b8975a',
  cream: '#f7f3ea',
  paper: '#ffffff',
  ink: '#14213d',
  muted: '#5f6b80',
  line: '#e3ddd0',
  amber: '#c98a14',
  red: '#b3261e',
  green: '#2e7d4f',
};

export const fonts = {
  serif: Platform.select({ web: 'Georgia, "Times New Roman", serif', ios: 'Georgia', default: 'serif' }),
  sans: Platform.select({ web: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', default: undefined }),
};

export const space = (n: number) => n * 4;
