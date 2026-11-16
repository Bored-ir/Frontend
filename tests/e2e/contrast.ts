import type { Locator } from '@playwright/test';

/** Computed opaque/translucent text contrast, including brightness interaction filters. */
export async function textContrast(locator: Locator): Promise<number> {
  return locator.evaluate((element) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    // This canvas resolves CSS colors through pixel reads, rather than rendering a scene.
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas is required for CSS color resolution');
    function color(value: string) {
      if (!context) return [0, 0, 0, 0];
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].map((channel, i) =>
        i === 3 ? channel / 255 : channel,
      );
    }
    const chain: Element[] = [];
    for (let current: Element | null = element; current; current = current.parentElement)
      chain.unshift(current);
    let background = [255, 255, 255];
    for (const ancestor of chain) {
      const rgba = color(getComputedStyle(ancestor).backgroundColor);
      const alpha = rgba[3] ?? 0;
      background = background.map((channel, i) => (rgba[i] ?? 0) * alpha + channel * (1 - alpha));
    }
    const style = getComputedStyle(element);
    const brightness = Number(style.filter.match(/brightness\(([0-9.]+)\)/)?.[1] ?? 1);
    const foreground = color(style.color);
    const alpha = foreground[3] ?? 1;
    const text = background.map((channel, i) =>
      Math.min(255, ((foreground[i] ?? 0) * alpha + channel * (1 - alpha)) * brightness),
    );
    background = background.map((channel) => Math.min(255, channel * brightness));
    function luminance(rgb: number[]) {
      const linear = rgb.map((channel) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return (linear[0] ?? 0) * 0.2126 + (linear[1] ?? 0) * 0.7152 + (linear[2] ?? 0) * 0.0722;
    }
    const a = luminance(text),
      b = luminance(background);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
}
