import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import { useEffect, useRef } from 'react';
import loginMarbleWaves from '../../../../assets/images/login-marble-waves.jpg';
import { cn } from '../../../../shared/lib/cn';
import { defaultSilkWaveParams, type SilkWaveParams } from './silk-wave-gl';

import { mountSilkWave } from './mount-silk-wave';
export type LoginWaveBackgroundProps = {
  className?: string;
  /** Light or dark wave asset from the parent theme. */
  imageSrc?: string;
} & Partial<SilkWaveParams>;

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
  const imageRef = useRef<HTMLImageElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = hostRef.current;
    const image = imageRef.current;
    if (reducedMotion || !host || !image) return;
    let frame = 0;
    let dispose: (() => void) | undefined;
    function schedule() {
      if (!host || !image || !image.naturalWidth) return;
      frame = requestAnimationFrame(() => {
        dispose = mountSilkWave(host, image, { speed, amplitude, frequency, intensity, phase });
      });
    }
    if (image.complete) schedule();
    else image.addEventListener('load', schedule, { once: true });
    return () => {
      cancelAnimationFrame(frame);
      image.removeEventListener('load', schedule);
      dispose?.();
    };
  }, [imageSrc, reducedMotion, speed, amplitude, frequency, intensity, phase]);
  return (
    <div
      ref={hostRef}
      dir="ltr"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden bg-bg', className)}
      aria-hidden
    >
      <img
        ref={imageRef}
        decoding="async"
        crossOrigin="anonymous"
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
