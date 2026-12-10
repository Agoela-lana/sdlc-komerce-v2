import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CascadePhase, PixelCascadeOverlay } from '../components/ui/PixelCascadeOverlay';

interface TransitionContextValue {
  isTransitioning: boolean;
  triggerPixelCascade: (onMidpoint?: () => void) => void;
}

const TransitionContext = createContext<TransitionContextValue>({
  isTransitioning: false,
  triggerPixelCascade: (cb) => cb?.(),
});

const COVER_DURATION_MS = 560;
const REVEAL_DURATION_MS = 580;

export const TransitionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [phase, setPhase] = useState<CascadePhase>('idle');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const triggerPixelCascade = useCallback((onMidpoint?: () => void) => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onMidpoint?.();
      return;
    }

    clearTimers();
    setPhase('covering');

    const midTimer = window.setTimeout(() => {
      onMidpoint?.();
      // Allow the new route to mount underneath before cascading out
      requestAnimationFrame(() => {
        setPhase('revealing');
      });

      const endTimer = window.setTimeout(() => {
        setPhase('idle');
      }, REVEAL_DURATION_MS);

      timersRef.current.push(endTimer);
    }, COVER_DURATION_MS);

    timersRef.current.push(midTimer);
  }, []);

  return (
    <TransitionContext.Provider
      value={{
        isTransitioning: phase !== 'idle',
        triggerPixelCascade,
      }}
    >
      {children}
      <PixelCascadeOverlay phase={phase} />
    </TransitionContext.Provider>
  );
};

export const usePageTransition = () => useContext(TransitionContext);
