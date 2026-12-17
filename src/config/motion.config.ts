import type { Transition, Variants } from 'framer-motion';

/**
 * Global Apple HIG motion tokens — GPU-compositor friendly (transform & opacity only).
 */
export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_SPRING = {
  snappy: { type: 'spring', stiffness: 520, damping: 36, mass: 0.75 } as Transition,
  gentle: { type: 'spring', stiffness: 380, damping: 32, mass: 0.85 } as Transition,
  dock: { type: 'spring', stiffness: 440, damping: 30, mass: 0.8 } as Transition,
  pill: { type: 'spring', stiffness: 500, damping: 38, mass: 0.7 } as Transition,
} as const;

export const MOTION_DURATION = {
  fast: 0.16,
  normal: 0.22,
  medium: 0.28,
} as const;

export const fadeSlideVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.normal, ease: MOTION_EASE },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE },
  },
};

export const staggerContainerVariants: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.02,
    },
  },
};

export const staggerCardVariants: Variants = {
  initial: { opacity: 0, y: 8, scale: 0.99 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: MOTION_DURATION.medium, ease: MOTION_EASE },
  },
};

export const accordionVariants: Variants = {
  initial: { opacity: 0, height: 0 },
  animate: {
    opacity: 1,
    height: 'auto',
    transition: {
      height: { duration: 0.22, ease: MOTION_EASE },
      opacity: { duration: 0.16, delay: 0.04 },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: {
      opacity: { duration: 0.12 },
      height: { duration: 0.18, ease: MOTION_EASE },
    },
  },
};

export const LIST_STAGGER_MAX_ITEMS = 12;
export const LIST_STAGGER_STEP_SEC = 0.032;

/**
 * Smooth top-to-bottom cascade entrance for list/table rows.
 * Delay is capped at `LIST_STAGGER_MAX_ITEMS` so long lists never feel sluggish.
 */
export function getListItemMotion(index: number) {
  const delay = Math.min(Math.max(index, 0), LIST_STAGGER_MAX_ITEMS) * LIST_STAGGER_STEP_SEC;
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: MOTION_DURATION.normal, delay, ease: MOTION_EASE },
  };
}

export const directionalSlideVariants = {
  initial: (dir: number) => ({ opacity: 0, x: dir >= 0 ? 18 : -18 }),
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: MOTION_DURATION.normal, ease: MOTION_EASE },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -14 : 14,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE },
  }),
};
