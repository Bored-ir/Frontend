import { useEffect, useRef, useState } from 'react';
import loginMarbleWaves from '../../../../assets/images/login-marble-waves.jpg';
import { cn } from '../../../../shared/lib/cn';
import {
  createSilkWaveBackground,
  defaultSilkWaveParams,
  type SilkWaveController,
  type SilkWaveParams,
} from './silk-wave-gl';

export type LoginWaveBackgroundProps = {
  className?: string;
  /** Light or dark wave asset from the parent theme. */
  imageSrc?: string;
} & Partial<SilkWaveParams>;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
      : false,
  );

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  return reduced;
}

function StaticWaveImage({ imageSrc, className }: { imageSrc: string; className?: string }) {
  return (
    <div
      dir="ltr"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden bg-bg', className)}
      aria-hidden
    >
      <img
        src={imageSrc}
        alt=""
        draggable={false}
        className="login-wave-image absolute inset-0 size-full object-cover object-center"
        width={1920}
        height={1080}
      />
    </div>
  );
}

/**
 * Auth wallpaper: WebGL UV silk-wave motion with static fallback.
 * Pass `imageSrc` from the page theme (light marble / dark waves).
 */
export function LoginWaveBackground({
  className,
  imageSrc = loginMarbleWaves,
  speed = defaultSilkWaveParams.speed,
  amplitude = defaultSilkWaveParams.amplitude,
  frequency = defaultSilkWaveParams.frequency,
  intensity = defaultSilkWaveParams.intensity,
  phase = defaultSilkWaveParams.phase,
}: LoginWaveBackgroundProps) {
  const reducedMotion = usePrefersReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<SilkWaveController | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      controllerRef.current?.destroy();
      controllerRef.current = null;
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const image = new Image();
    image.decoding = 'async';
    // Same-origin Vite assets; keeps tex upload reliable across browsers.
    image.crossOrigin = 'anonymous';
    image.src = imageSrc;

    const start = () => {
      if (cancelled || !image.complete || image.naturalWidth === 0) return;
      controllerRef.current?.destroy();
      const controller = createSilkWaveBackground(canvas, image, defaultSilkWaveParams);
      controllerRef.current = controller;
      if (!controller) {
        queueMicrotask(() => {
          if (!cancelled) setWebglFailed(true);
        });
        return;
      }
      controller.setParams({ speed, amplitude, frequency, intensity, phase });
      queueMicrotask(() => {
        if (!cancelled) setWebglFailed(false);
      });
    };

    if (image.complete) start();
    else image.addEventListener('load', start, { once: true });
    const onError = () => {
      queueMicrotask(() => {
        if (!cancelled) setWebglFailed(true);
      });
    };
    image.addEventListener('error', onError, { once: true });

    return () => {
      cancelled = true;
      image.removeEventListener('load', start);
      image.removeEventListener('error', onError);
      controllerRef.current?.destroy();
      controllerRef.current = null;
    };
    // Params are applied via setParams in a separate effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- image/motion only
  }, [imageSrc, reducedMotion]);

  useEffect(() => {
    controllerRef.current?.setParams({ speed, amplitude, frequency, intensity, phase });
  }, [speed, amplitude, frequency, intensity, phase]);

  if (reducedMotion || webglFailed) {
    return (
      <StaticWaveImage imageSrc={imageSrc} {...(className !== undefined ? { className } : {})} />
    );
  }

  return (
    <div
      dir="ltr"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden bg-bg', className)}
      aria-hidden
    >
      <img
        src={imageSrc}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover object-center"
        width={1920}
        height={1080}
      />
      <canvas ref={canvasRef} className="login-wave-image absolute inset-0 size-full" />
    </div>
  );
}
