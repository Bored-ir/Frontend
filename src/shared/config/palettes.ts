/**
 * Approved product palettes. Theme families preserve their own light and dark mode palettes.
 */
import type { ProfileTheme, Theme } from './theme';

type Palette = {
  name: string;
  mode: Theme;
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  primary: string;
  secondary: string;
  accent: string;
  accent2: string;
  accent3: string;
};

export const graphiteSunset = {
  name: 'Graphite Sunset',
  mode: 'dark',
  bg: '#151821',
  surface: '#1E2230',
  surface2: '#2A3042',
  border: '#454E67',
  text: '#F7F2F0',
  primary: '#7C4EEB',
  secondary: '#A78BFA',
  accent: '#F59E0B',
  accent2: '#FDBA74',
  accent3: '#F4B8BB',
} as const;

export const warmStone = {
  name: 'Warm Stone',
  mode: 'light',
  bg: '#FAF6F1',
  surface: '#FFFFFF',
  surface2: '#F1E7DD',
  border: '#D8C7B7',
  text: '#332B27',
  primary: '#7C5CE6',
  secondary: '#A78BFA',
  accent: '#F4B183',
  accent2: '#E7C6A9',
  accent3: '#B39DDB',
} as const;

export const cosmicBlue = {
  name: 'Cosmic Blue',
  mode: 'dark',
  bg: '#0B1020',
  surface: '#121A2F',
  surface2: '#182443',
  border: '#2A3B66',
  text: '#EAF1FF',
  primary: '#2F80FF',
  secondary: '#6C63FF',
  accent: '#23C7FF',
  accent2: '#8B5CF6',
  accent3: '#4DA3FF',
} as const;

export const pearlBlue = {
  name: 'Pearl Blue',
  mode: 'light',
  bg: '#F6F8FF',
  surface: '#FFFFFF',
  surface2: '#EEF3FF',
  border: '#C8D6F2',
  text: '#1D2A44',
  primary: '#2563EB',
  secondary: '#4F8CFF',
  accent: '#7CB3FF',
  accent2: '#A7C8FF',
  accent3: '#5B7CFA',
} as const;

export const oceanForest = {
  name: 'Ocean Forest',
  mode: 'dark',
  bg: '#071A1F',
  surface: '#0D2830',
  surface2: '#123944',
  border: '#24515F',
  text: '#E7FCF8',
  primary: '#12B8C8',
  secondary: '#1ED6A5',
  accent: '#5EEAD4',
  accent2: '#7CFFCB',
  accent3: '#0EA5AB',
} as const;

export const softSage = {
  name: 'Soft Sage',
  mode: 'light',
  bg: '#F4F8F3',
  surface: '#FFFFFF',
  surface2: '#E9F2E7',
  border: '#C8D9C5',
  text: '#22352C',
  primary: '#159A8C',
  secondary: '#43BFAE',
  accent: '#7BD3C0',
  accent2: '#A5E2D6',
  accent3: '#0F766E',
} as const;

type ThemePalette = {
  id: ProfileTheme;
  name: { en: string; fa: string };
  light: Palette;
  dark: Palette;
};

export const nexumThemePalettes = [
  {
    id: 'theme_1',
    name: { en: 'Warm Stone', fa: 'سنگ گرم' },
    light: warmStone,
    dark: graphiteSunset,
  },
  {
    id: 'theme_2',
    name: { en: 'Cosmic Blue', fa: 'آبی کیهانی' },
    light: pearlBlue,
    dark: cosmicBlue,
  },
  {
    id: 'theme_3',
    name: { en: 'Ocean Forest', fa: 'جنگل اقیانوسی' },
    light: softSage,
    dark: oceanForest,
  },
] satisfies readonly ThemePalette[];

export const profileThemePalettes = [
  ...nexumThemePalettes,
  {
    id: 'trello',
    name: { en: 'Trello', fa: 'ترلو' },
    light: { primary: '#1868DB' },
    dark: { primary: '#669DF1' },
  },
] satisfies readonly (Pick<ThemePalette, 'id' | 'name'> & {
  light: Pick<Palette, 'primary'>;
  dark: Pick<Palette, 'primary'>;
})[];

export const paletteSwatches = [
  { key: 'bg', label: 'BG', className: 'bg-bg' },
  { key: 'surface', label: 'Surface', className: 'bg-surface' },
  { key: 'surface2', label: 'Surface 2', className: 'bg-surface-2' },
  { key: 'border', label: 'Border', className: 'bg-border' },
  { key: 'text', label: 'Text', className: 'bg-text' },
  { key: 'primary', label: 'Primary', className: 'bg-primary' },
  { key: 'secondary', label: 'Secondary', className: 'bg-secondary' },
  { key: 'accent', label: 'Accent', className: 'bg-accent' },
  { key: 'accent2', label: 'Accent 2', className: 'bg-accent-2' },
  { key: 'accent3', label: 'Accent 3', className: 'bg-accent-3' },
] as const;

export type PaletteTokenKey = (typeof paletteSwatches)[number]['key'];
