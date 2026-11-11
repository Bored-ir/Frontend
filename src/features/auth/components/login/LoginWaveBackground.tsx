import { cn } from '../../../../shared/lib/cn';
import loginMarbleWaves from '../../../../assets/images/login-marble-waves.jpg';

type LoginWaveBackgroundProps = {
  className?: string;
  /** Decorative backdrop image. Defaults to the light marble waves. */
  imageSrc?: string;
};

function WaveSlide({ imageSrc }: { imageSrc: string }) {
  return (
    <div className="login-wave-slide relative h-full w-1/2 shrink-0">
      <img
        src={imageSrc}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 size-full max-w-none object-cover object-center"
        width={1920}
        height={1080}
      />
    </div>
  );
}

/**
 * Continuous RTL drift using two copies, but:
 * - a soft static base fills any transparency
 * - wide edge masks dissolve the join instead of a hard line
 */
export function LoginWaveBackground({
  className,
  imageSrc = loginMarbleWaves,
}: LoginWaveBackgroundProps) {
  return (
    <div
      className={cn('pointer-events-none absolute inset-0 overflow-hidden bg-bg', className)}
      aria-hidden
    >
      <img
        src={imageSrc}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full scale-110 object-cover object-center blur-[10px] saturate-125"
        width={1920}
        height={1080}
      />
      <div className="login-wave-track absolute inset-y-0 start-0 flex h-full">
        <WaveSlide imageSrc={imageSrc} />
        <WaveSlide imageSrc={imageSrc} />
      </div>
    </div>
  );
}
