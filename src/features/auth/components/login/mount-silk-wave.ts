import {
  createSilkWaveBackground,
  type SilkWaveController,
  type SilkWaveParams,
} from './silk-wave-gl';
import type { WaveMessage } from './silk-wave.worker';

function createCanvas(host: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'login-wave-image absolute inset-0 size-full';
  const { width, height } = pixelSize(host);
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function pixelSize(host: HTMLElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  return {
    width: Math.max(1, Math.floor(host.clientWidth * dpr)),
    height: Math.max(1, Math.floor(host.clientHeight * dpr)),
  };
}

export function mountSilkWave(host: HTMLElement, image: HTMLImageElement, params: SilkWaveParams) {
  let disposed = false;
  let worker: Worker | undefined;
  let controller: SilkWaveController | null = null;
  let canvas = createCanvas(host);
  function resize() {
    const { width, height } = pixelSize(host);
    controller?.resize(width, height);
    worker?.postMessage({ type: 'resize', width, height } satisfies WaveMessage);
  }
  function fallback() {
    if (disposed) return;
    worker?.terminate();
    worker = undefined;
    // A transferred canvas cannot acquire another context on the main thread.
    canvas.remove();
    canvas = createCanvas(host);
    controller = createSilkWaveBackground(canvas, image, params);
    if (controller) host.append(canvas);
  }
  async function start() {
    if (
      !canvas.transferControlToOffscreen ||
      typeof Worker === 'undefined' ||
      typeof createImageBitmap === 'undefined'
    ) {
      fallback();
      return;
    }
    // WebGL ignores UNPACK_FLIP_Y_WEBGL on ImageBitmap sources.
    const bitmap = await createImageBitmap(image, { imageOrientation: 'flipY' });
    if (disposed) {
      bitmap.close();
      return;
    }
    try {
      const target = canvas.transferControlToOffscreen();
      const renderer = new Worker(new URL('./silk-wave.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker = renderer;
      renderer.onmessage = ({ data }: MessageEvent<unknown>) => {
        if (disposed || worker !== renderer) return;
        if (data !== 'ready') {
          fallback();
          return;
        }
        host.append(canvas);
        resize();
      };
      renderer.onerror = (event) => {
        event.preventDefault();
        if (worker === renderer) fallback();
      };
      renderer.postMessage(
        { type: 'start', canvas: target, image: bitmap, params } satisfies WaveMessage,
        [target, bitmap],
      );
    } finally {
      bitmap.close();
    }
  }
  void start().catch(fallback);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  window.addEventListener('resize', resize);
  return () => {
    disposed = true;
    observer.disconnect();
    window.removeEventListener('resize', resize);
    worker?.terminate();
    controller?.destroy();
    canvas.remove();
  };
}
