import { useCallback, useEffect, useState, type RefObject } from 'react';

function skipDemoMotion() {
  return (
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    typeof IntersectionObserver !== 'function'
  );
}

export function useLandingDemoPlayback(
  rootRef: RefObject<HTMLElement | null>,
  stepCount: number,
  intervalMs: number,
) {
  const skipMotion = skipDemoMotion();
  const [step, setStep] = useState(skipMotion ? stepCount : 0);
  const [paused, setPaused] = useState(skipMotion);
  const [active, setActive] = useState(skipMotion);

  useEffect(() => {
    if (skipMotion) return;
    const node = rootRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setActive(true);
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootRef, skipMotion]);

  useEffect(() => {
    if (!active || paused || step >= stepCount) return;
    const timer = window.setTimeout(() => setStep((current) => current + 1), intervalMs);
    return () => window.clearTimeout(timer);
  }, [active, intervalMs, paused, step, stepCount]);

  const pause = useCallback(() => {
    setPaused(true);
    setStep(stepCount);
  }, [stepCount]);

  return { step, paused, pause, complete: step >= stepCount, skipMotion };
}
