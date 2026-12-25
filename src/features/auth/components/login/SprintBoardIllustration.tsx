import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { Language } from '../../../../shared/config/locale';

const AnimatedSprintBoard = lazy(() =>
  import('./AnimatedSprintBoard').then((m) => ({ default: m.AnimatedSprintBoard })),
);

export function SprintBoardIllustration({ language }: { language: Language }) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const node = container.current;
    if (!node || ready) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setReady(true);
      },
      { rootMargin: '100px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ready]);
  return (
    // Reserve the fixed header, column and padding heights at each board breakpoint.
    <div
      ref={container}
      className="mx-auto w-full max-w-xl lg:mx-0 lg:max-w-none min-h-[calc(16.75rem+2px)] min-[400px]:min-h-[calc(17.75rem+2px)] sm:min-h-[calc(19.25rem+2px)]"
    >
      {ready && (
        <Suspense fallback={null}>
          <AnimatedSprintBoard language={language} />
        </Suspense>
      )}
    </div>
  );
}
