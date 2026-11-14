export const homeIconRegistry = {
  'graduation-cap': {
    path: 'M2 9 12 4l10 5-10 5L2 9Zm4 2.2v5.1c3.7 2.5 8.3 2.5 12 0v-5.1M22 9v6',
    style: 'bg-primary-soft text-primary-foreground',
  },
  terminal: {
    path: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 4 3 3-3 3m6 0h4',
    style: 'bg-primary-soft text-primary',
  },
  flask: {
    path: 'M9 3h6m-5 0v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3m-7 11h12',
    style: 'bg-warning-soft text-warning-foreground',
  },
  sparkles: {
    path: 'm12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3Zm7 11 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14ZM5 2l.7 2.3L8 5l-2.3.7L5 8l-.7-2.3L2 5l2.3-.7L5 2Z',
    style: 'bg-bg border border-border text-primary',
  },
  board: {
    path: 'M5 3h14v18H5zM9 7v4m3-4v7m3-7v3',
    style: 'bg-bg border border-border text-primary',
  },
  mobile: {
    path: 'M7 2h10v20H7zM10 5h4m-3 14h2',
    style: 'bg-bg border border-border text-primary',
  },
  globe: {
    path: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-9-10h18M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z',
    style: 'bg-surface-2 text-text-muted',
  },
  eye: {
    path: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
    style: 'bg-warning-soft text-warning-foreground',
  },
  calendar: {
    path: 'M4 4h16v17H4zM8 2v4m8-4v4M4 9h16m-12 4h2m3 0h2m-7 4h2m3 0h2',
    style: 'bg-bg border border-border text-text-muted',
  },
  folder: {
    path: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
    style: 'bg-primary-soft text-primary',
  },
  star: {
    path: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z',
    style: 'bg-warning-soft text-warning-foreground',
  },
  chart: {
    path: 'M4 19V5m0 14h17M7 15l4-4 3 2 6-7',
    style: 'bg-primary-soft text-primary-foreground',
  },
  code: {
    path: 'm8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 14',
    style: 'bg-primary-soft text-primary',
  },
  palette: {
    path: 'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.1-2.5H19a2 2 0 0 0 2-2A10 10 0 0 0 12 3ZM7 12h.01M9 8h.01m6 0h.01m2 4h.01',
    style: 'bg-accent-2/40 text-text',
  },
  lightbulb: {
    path: 'M9 18h6m-5 4h4m-6-7a7 7 0 1 1 8 0c-1 .8-1 1-1 3h-6c0-2-.1-2.2-1-3Z',
    style: 'bg-warning-soft text-warning-foreground',
  },
  rocket: {
    path: 'M14 4c3-2 6-2 6-2s0 3-2 6l-6 6-4-4 6-6ZM8 10l-4 1-2 4 6-1m6 2-1 4-4 2 1-6m5-10h.01M5 19l-2 2',
    style: 'bg-primary-soft text-primary-foreground',
  },
  briefcase: {
    path: 'M3 8h18v13H3zM8 8V5h8v3M3 13h18m-11 0v2h4v-2',
    style: 'bg-surface-2 text-text-muted',
  },
  music: {
    path: 'M9 18V5l12-2v13M9 8l12-2M6 21a3 2 0 1 0 0-4 3 2 0 0 0 0 4Zm12-2a3 2 0 1 0 0-4 3 2 0 0 0 0 4Z',
    style: 'bg-accent-2/40 text-text',
  },
  camera: {
    path: 'M3 7h4l2-3h6l2 3h4v13H3zM12 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
    style: 'bg-primary-soft text-primary',
  },
  heart: {
    path: 'M20.8 8.8c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.8 2.8Z',
    style: 'bg-danger-soft text-danger-foreground',
  },
} as const;

export type HomeIconCode = keyof typeof homeIconRegistry;
export const homeIconCodes = Object.keys(homeIconRegistry) as HomeIconCode[];
