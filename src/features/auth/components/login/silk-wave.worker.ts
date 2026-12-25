import {
  createSilkWaveBackground,
  type SilkWaveController,
  type SilkWaveParams,
} from './silk-wave-gl';

export type WaveMessage =
  | { type: 'start'; canvas: OffscreenCanvas; image: ImageBitmap; params: SilkWaveParams }
  | { type: 'resize'; width: number; height: number };

let controller: SilkWaveController | null = null;
self.onmessage = ({ data }: MessageEvent<WaveMessage>) => {
  if (data.type === 'resize') {
    controller?.resize(data.width, data.height);
    return;
  }
  try {
    controller = createSilkWaveBackground(data.canvas, data.image, data.params);
    self.postMessage(controller ? 'ready' : 'unsupported');
  } finally {
    data.image.close();
  }
};
