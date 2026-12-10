import React from 'react';

export type CascadePhase = 'idle' | 'covering' | 'revealing';

interface PixelCascadeOverlayProps {
  phase: CascadePhase;
}

/**
 * Full-screen morphing radial-circle transition overlay for Auth -> Home.
 * Expands a smooth circular portal from the center to cover the auth screen,
 * then parts/fades away to reveal the Home dashboard.
 */
export const PixelCascadeOverlay: React.FC<PixelCascadeOverlayProps> = ({ phase }) => {
  if (phase === 'idle') return null;

  const isCovering = phase === 'covering';

  return (
    <>
      <style>{`
        @keyframes authPortalIn {
          0% {
            transform: translate(-50%, -50%) scale(0);
            opacity: 0.7;
          }
          100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 1;
          }
        }
        @keyframes authPortalOut {
          0% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.15);
            opacity: 0;
          }
        }
      `}</style>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden"
      >
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '160vmax',
            height: '160vmax',
            borderRadius: '9999px',
            background:
              'radial-gradient(circle, var(--bg-canvas) 60%, color-mix(in srgb, var(--sys-blue) 22%, var(--bg-canvas)) 100%)',
            boxShadow: '0 0 80px color-mix(in srgb, var(--sys-blue) 25%, transparent)',
            animationName: isCovering ? 'authPortalIn' : 'authPortalOut',
            animationDuration: isCovering ? '480ms' : '500ms',
            animationTimingFunction: isCovering
              ? 'cubic-bezier(0.22, 1, 0.36, 1)'
              : 'cubic-bezier(0.4, 0, 0.2, 1)',
            animationFillMode: 'both',
          }}
        />
      </div>
    </>
  );
};
