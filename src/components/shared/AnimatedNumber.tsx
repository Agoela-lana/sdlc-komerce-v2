import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Smooth GPU-light numeric count-up using requestAnimationFrame.
 * Respects OS prefers-reduced-motion and handles integers or 1-decimal values cleanly.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  durationMs = 420,
  className,
}: {
  value: number;
  decimals?: number;
  durationMs?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState<number>(safeTarget);
  const fromRef = useRef<number>(safeTarget);

  useEffect(() => {
    if (prefersReduced || durationMs <= 0) {
      fromRef.current = safeTarget;
      setDisplay(safeTarget);
      return;
    }

    const startVal = fromRef.current;
    if (startVal === safeTarget) return;

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Apple ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + (safeTarget - startVal) * eased;
      setDisplay(next);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = safeTarget;
        setDisplay(safeTarget);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      fromRef.current = safeTarget;
    };
  }, [safeTarget, durationMs, prefersReduced]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals).replace(/\.0$/, '')
      : String(Math.round(display));

  return <span className={className}>{formatted}</span>;
}
