/**
 * Approved product palettes — Graphite Sunset (dark) and Warm Stone (light).
 * Hex values match the design sheet; CSS tokens in global.css consume the same colors.
 */
export const graphiteSunset = {
  name: 'Graphite Sunset',
  mode: 'dark',
  bg: '#151821',
  surface: '#1E2230',
  surface2: '#2A3042',
  border: '#454E67',
  text: '#F7F2F0',
  primary: '#8B5CF6',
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
