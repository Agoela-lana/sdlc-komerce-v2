import React, { useEffect, useRef, useState } from 'react';

interface KetupatSpec {
  id: string;
  size: number;
  baseRope: number;
  swayDur: string;
  swayDelay: string;
  offsetX: number;
}

interface StarSpec {
  left: string;
  top: number;
  size: number;
  dur: string;
  delay: string;
  kind: 'sparkle' | 'dot';
  color: string;
}

const TOP_STARS: StarSpec[] = [
  { left: '4%', top: 14, size: 12, dur: '2.8s', delay: '-0.4s', kind: 'sparkle', color: '#FDE68A' },
  { left: '9%', top: 48, size: 3, dur: '3.6s', delay: '-1.5s', kind: 'dot', color: '#FEF9C3' },
  { left: '14%', top: 22, size: 10, dur: '3.2s', delay: '-2.1s', kind: 'sparkle', color: '#FCD34D' },
  { left: '20%', top: 64, size: 2.5, dur: '2.6s', delay: '-0.9s', kind: 'dot', color: '#FFFFFF' },
  { left: '26%', top: 18, size: 14, dur: '3.9s', delay: '-1.2s', kind: 'sparkle', color: '#FDE68A' },
  { left: '33%', top: 44, size: 3, dur: '3.1s', delay: '-2.5s', kind: 'dot', color: '#FCD34D' },
  { left: '39%', top: 12, size: 9, dur: '2.9s', delay: '-0.6s', kind: 'sparkle', color: '#FEF9C3' },
  { left: '45%', top: 58, size: 2.5, dur: '3.7s', delay: '-1.8s', kind: 'dot', color: '#FFFFFF' },
  { left: '51%', top: 24, size: 13, dur: '3.4s', delay: '-2.7s', kind: 'sparkle', color: '#FCD34D' },
  { left: '57%', top: 40, size: 3, dur: '2.5s', delay: '-0.3s', kind: 'dot', color: '#FDE68A' },
  { left: '63%', top: 15, size: 10, dur: '3.8s', delay: '-1.4s', kind: 'sparkle', color: '#FEF9C3' },
  { left: '69%', top: 54, size: 2.5, dur: '3.0s', delay: '-2.2s', kind: 'dot', color: '#FFFFFF' },
  { left: '75%', top: 20, size: 14, dur: '3.5s', delay: '-0.8s', kind: 'sparkle', color: '#FDE68A' },
  { left: '81%', top: 46, size: 3, dur: '2.7s', delay: '-1.9s', kind: 'dot', color: '#FCD34D' },
  { left: '87%', top: 14, size: 11, dur: '3.3s', delay: '-2.4s', kind: 'sparkle', color: '#FEF9C3' },
  { left: '94%', top: 38, size: 3, dur: '3.6s', delay: '-1.1s', kind: 'dot', color: '#FDE68A' },
];

const KETUPAT_CLUSTER: KetupatSpec[] = [
  { id: 'left', size: 46, baseRope: 42, swayDur: '3.6s', swayDelay: '-0.8s', offsetX: 0 },
  { id: 'center', size: 68, baseRope: 78, swayDur: '4.4s', swayDelay: '-2.1s', offsetX: 40 },
  { id: 'right', size: 52, baseRope: 54, swayDur: '3.9s', swayDelay: '-1.3s', offsetX: 98 },
];

/**
 * Woven Ketupat SVG matching the reference illustration:
 * - Diamond woven 4x4 checkerboard in alternating bright lime & rich green
 * - Glossy top-right rim highlight + crisp dark-green outline
 * - Two notched swallowtail ribbon tails at the bottom
 */
function KetupatSvg({ size, idPrefix }: { size: number; idPrefix: string }) {
  const clipId = `ketupat-clip-${idPrefix}`;
  const gradId = `ketupat-tail-${idPrefix}`;

  return (
    <svg
      width={size}
      height={Math.round(size * 1.24)}
      viewBox="0 0 80 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-[0_4px_10px_rgba(27,67,10,0.22)] select-none"
    >
      <defs>
        <clipPath id={clipId}>
          {/* Rounded diamond body */}
          <rect
            x="40"
            y="8"
            width="44"
            height="44"
            rx="9"
            transform="rotate(45 40 8)"
          />
        </clipPath>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6BB821" />
          <stop offset="100%" stopColor="#3B7A0E" />
        </linearGradient>
      </defs>

      {/* Bottom Two Swallowtail Ribbon Tails */}
      <path
        d="M35 66 L21 96 L29 90 L35 95 L41 69 Z"
        fill={`url(#${gradId})`}
        stroke="#275309"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M45 66 L59 96 L51 90 L45 95 L39 69 Z"
        fill={`url(#${gradId})`}
        stroke="#275309"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Woven 4x4 Checkerboard Diamond Body */}
      <g clipPath={`url(#${clipId})`}>
        <g transform="rotate(45 40 8)">
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3].map((col) => {
              const isLight = (row + col) % 2 === 0;
              return (
                <rect
                  key={`${row}-${col}`}
                  x={40 + col * 11}
                  y={8 + row * 11}
                  width="11.2"
                  height="11.2"
                  fill={isLight ? '#AEDB36' : '#539E17'}
                />
              );
            })
          )}
          {/* Subtle woven strip bevels */}
          {[1, 2, 3].map((n) => (
            <React.Fragment key={n}>
              <line
                x1={40 + n * 11}
                y1="8"
                x2={40 + n * 11}
                y2="52"
                stroke="#2D5E0A"
                strokeOpacity="0.35"
                strokeWidth="0.9"
              />
              <line
                x1="40"
                y1={8 + n * 11}
                x2="84"
                y2={8 + n * 11}
                stroke="#2D5E0A"
                strokeOpacity="0.35"
                strokeWidth="0.9"
              />
            </React.Fragment>
          ))}
        </g>
      </g>

      {/* Glossy highlight along upper-right edge */}
      <path
        d="M40 10.5 L68 38.5"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Crisp dark-green outer border of diamond */}
      <rect
        x="40"
        y="8"
        width="44"
        height="44"
        rx="9"
        transform="rotate(45 40 8)"
        stroke="#275309"
        strokeWidth="2.1"
      />
    </svg>
  );
}

/**
 * Single draggable hanging Ketupat with elastic ribbon stretching
 * and underdamped spring bounce-back on release.
 */
function DraggableKetupat({ spec }: { spec: KetupatSpec }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const posRef = useRef({ x: 0, y: 0 });
  const velRef = useRef({ x: 0, y: 0 });
  const dragOriginRef = useRef<{ startX: number; startY: number; initX: number; initY: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startSpringReturn = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const stiffness = 0.16; // spring pull strength
    const damping = 0.78;   // < 1 gives playful elastic bounce

    const tick = () => {
      const p = posRef.current;
      const v = velRef.current;

      const ax = -stiffness * p.x;
      const ay = -stiffness * p.y;

      v.x = (v.x + ax) * damping;
      v.y = (v.y + ay) * damping;

      p.x += v.x;
      p.y += v.y;

      if (
        Math.abs(p.x) < 0.25 &&
        Math.abs(p.y) < 0.25 &&
        Math.abs(v.x) < 0.25 &&
        Math.abs(v.y) < 0.25
      ) {
        posRef.current = { x: 0, y: 0 };
        velRef.current = { x: 0, y: 0 };
        setPos({ x: 0, y: 0 });
        rafRef.current = null;
        return;
      }

      setPos({ x: p.x, y: p.y });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setDragging(true);
    velRef.current = { x: 0, y: 0 };
    dragOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initX: posRef.current.x,
      initY: posRef.current.y,
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!dragOriginRef.current) return;
      const rawX = dragOriginRef.current.initX + (ev.clientX - dragOriginRef.current.startX);
      const rawY = dragOriginRef.current.initY + (ev.clientY - dragOriginRef.current.startY);
      // Elastic clamp so it stretches playfully without leaving viewport
      const clampedX = Math.max(-220, Math.min(90, rawX));
      const clampedY = Math.max(-24, Math.min(240, rawY));
      posRef.current = { x: clampedX, y: clampedY };
      setPos({ x: clampedX, y: clampedY });
    };

    const detach = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      cleanupDragRef.current = null;
    };

    const onPointerUp = () => {
      detach();
      dragOriginRef.current = null;
      setDragging(false);
      startSpringReturn();
    };

    cleanupDragRef.current?.();
    cleanupDragRef.current = detach;
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  // Dynamic rope length & angle from top anchor (0, 0) to (pos.x, baseRope + pos.y)
  const ropeDy = Math.max(16, spec.baseRope + pos.y);
  const ropeLength = Math.hypot(pos.x, ropeDy);
  const ropeAngleDeg = (Math.atan2(-pos.x, ropeDy) * 180) / Math.PI;
  const ribbonWidth = Math.max(6, Math.round(spec.size * 0.16));

  const isResting = !dragging && pos.x === 0 && pos.y === 0;

  return (
    <div
      className={isResting ? 'ketupat-sway' : undefined}
      style={
        {
          position: 'absolute',
          top: 0,
          left: `${spec.offsetX}px`,
          width: `${spec.size}px`,
          transformOrigin: 'top center',
          '--ketupat-sway-dur': spec.swayDur,
          '--ketupat-sway-delay': spec.swayDelay,
        } as React.CSSProperties
      }
    >
      {/* Dynamic Stretching Hanging Ribbon */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          width: `${ribbonWidth}px`,
          height: `${ropeLength + 8}px`,
          marginLeft: `${-ribbonWidth / 2}px`,
          transformOrigin: 'top center',
          transform: `rotate(${ropeAngleDeg}deg)`,
          background: 'linear-gradient(90deg, #6EC01E 0%, #4D9814 55%, #37730D 100%)',
          borderLeft: '1px solid #275309',
          borderRight: '1px solid #275309',
          borderBottomLeftRadius: '3px',
          borderBottomRightRadius: '3px',
        }}
      />

      {/* Draggable Ketupat Body */}
      <div
        role="button"
        tabIndex={-1}
        aria-label="Hiasan ketupat Ramadhan (tarik untuk bermain)"
        onPointerDown={handlePointerDown}
        className="pointer-events-auto cursor-grab active:cursor-grabbing select-none touch-none"
        style={{
          position: 'relative',
          transform: `translate3d(${pos.x}px, ${ropeDy - 6}px, 0) rotate(${ropeAngleDeg * 0.75}deg)`,
          transition: dragging ? 'none' : undefined,
        }}
      >
        <KetupatSvg size={spec.size} idPrefix={spec.id} />
      </div>
    </div>
  );
}

export function RamadhanOverlay() {
  return (
    <>
      {/* Dark-mode-only twinkling stars in the upper band below header */}
      <div
        aria-hidden="true"
        className="hidden dark:block pointer-events-none fixed inset-x-0 top-[52px] h-[110px] z-[14] overflow-hidden"
      >
        {TOP_STARS.map((star, idx) =>
          star.kind === 'sparkle' ? (
            <svg
              key={idx}
              width={star.size}
              height={star.size}
              viewBox="0 0 16 16"
              fill="none"
              className="ramadhan-star absolute"
              style={
                {
                  left: star.left,
                  top: `${star.top}px`,
                  '--star-dur': star.dur,
                  '--star-delay': star.delay,
                  filter: `drop-shadow(0 0 4px ${star.color})`,
                } as React.CSSProperties
              }
            >
              <path
                d="M8 0.5C8.4 4.8 11.2 7.6 15.5 8C11.2 8.4 8.4 11.2 8 15.5C7.6 11.2 4.8 8.4 0.5 8C4.8 7.6 7.6 4.8 8 0.5Z"
                fill={star.color}
              />
            </svg>
          ) : (
            <span
              key={idx}
              className="ramadhan-star absolute rounded-full"
              style={
                {
                  left: star.left,
                  top: `${star.top}px`,
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  backgroundColor: star.color,
                  boxShadow: `0 0 6px ${star.color}`,
                  '--star-dur': star.dur,
                  '--star-delay': star.delay,
                } as React.CSSProperties
              }
            />
          )
        )}
      </div>

      {/* Interactive Hanging Ketupat Cluster (Top-Right below header) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[52px] right-6 z-[25] w-[156px] h-[220px] overflow-visible"
      >
        {KETUPAT_CLUSTER.map((spec) => (
          <DraggableKetupat key={spec.id} spec={spec} />
        ))}
      </div>
    </>
  );
}
