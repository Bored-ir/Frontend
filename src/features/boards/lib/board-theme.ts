import type { CSSProperties } from 'react';

export type BoardThemePresetId = 'default' | `bg-${number}`;

export type BoardThemeValue = {
  preset: BoardThemePresetId;
  customImage?: string;
};

export type BoardThemePreset = {
  id: BoardThemePresetId;
  label: { en: string; fa: string };
  image?: string;
  swatch?: string;
};

export const MAX_BOARD_IMAGE_BYTES = 2 * 1024 * 1024;

const backgroundModules = import.meta.glob<string>(
  '../../../assets/images/board-backgrounds/*.{jpg,jpeg,jfif,png,webp}',
  { eager: true, import: 'default', query: '?url' },
);

const imagePresets: BoardThemePreset[] = Object.entries(backgroundModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url], index) => {
    const num = index + 1;
    return {
      id: `bg-${num}` as BoardThemePresetId,
      label: {
        en: `Background ${num}`,
        fa: `پس‌زمینه ${num.toLocaleString('fa-IR')}`,
      },
      image: url,
    };
  });

export const boardThemePresets: BoardThemePreset[] = [
  {
    id: 'default',
    label: { en: 'Default', fa: 'پیش‌فرض' },
    swatch: 'linear-gradient(135deg, #e7e5e4, #f5f5f4)',
  },
  ...imagePresets,
];

const storageKey = (boardId: number) => `tak-ray-board-theme:${boardId}`;

export function isBoardThemePresetId(value: unknown): value is BoardThemePresetId {
  return typeof value === 'string' && boardThemePresets.some((preset) => preset.id === value);
}

export function presetIdToCoverImageId(preset: BoardThemePresetId): number | null {
  if (preset === 'default') return null;
  const num = Number(preset.replace('bg-', ''));
  return Number.isInteger(num) && num >= 1 && num <= 20 ? num : null;
}

export function coverImageIdToPresetId(id: number | null | undefined): BoardThemePresetId {
  if (typeof id !== 'number' || !Number.isInteger(id)) return 'default';
  const candidate = `bg-${id}`;
  return isBoardThemePresetId(candidate) ? candidate : 'default';
}

export function readBoardTheme(boardId: number): BoardThemeValue {
  try {
    const raw = localStorage.getItem(storageKey(boardId));
    if (!raw) return { preset: 'default' };
    if (isBoardThemePresetId(raw)) return { preset: raw };
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const record = parsed as Record<string, unknown>;
      const preset = isBoardThemePresetId(record.preset) ? record.preset : 'default';
      const customImage =
        typeof record.customImage === 'string' && record.customImage.startsWith('data:image/')
          ? record.customImage
          : undefined;
      return customImage ? { preset, customImage } : { preset };
    }
    return { preset: 'default' };
  } catch {
    return { preset: 'default' };
  }
}

export function saveBoardTheme(boardId: number, value: BoardThemeValue): boolean {
  try {
    if (value.preset === 'default' && !value.customImage) {
      localStorage.removeItem(storageKey(boardId));
    } else {
      localStorage.setItem(storageKey(boardId), JSON.stringify(value));
    }
    return true;
  } catch {
    return false;
  }
}

export function resolveBoardBackgroundStyle(value: BoardThemeValue): CSSProperties | undefined {
  const imageUrl =
    value.customImage ?? boardThemePresets.find((entry) => entry.id === value.preset)?.image;
  if (!imageUrl) return undefined;
  return {
    backgroundImage: `url(${JSON.stringify(imageUrl)})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    borderRadius: '0.75rem',
    minHeight: '100%',
    paddingBottom: '1rem',
  };
}
