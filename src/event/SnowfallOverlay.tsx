import React from 'react';

interface FlakeSpec {
  left: string;
  size: number;
  dur: string;
  delay: string;
  drift: string;
  opacity: number;
}

const FLAKES: FlakeSpec[] = [
  { left: '4%', size: 3, dur: '10s', delay: '-2s', drift: '18px', opacity: 0.7 },
  { left: '9%', size: 4, dur: '13s', delay: '-6s', drift: '-20px', opacity: 0.8 },
  { left: '14%', size: 2.5, dur: '9.5s', delay: '-1s', drift: '14px', opacity: 0.6 },
  { left: '19%', size: 4.5, dur: '14s', delay: '-9s', drift: '-16px', opacity: 0.75 },
  { left: '24%', size: 3, dur: '11s', delay: '-4s', drift: '22px', opacity: 0.65 },
  { left: '29%', size: 3.5, dur: '12.5s', delay: '-7s', drift: '-14px', opacity: 0.8 },
  { left: '34%', size: 2.5, dur: '9s', delay: '-3s', drift: '16px', opacity: 0.55 },
  { left: '39%', size: 4, dur: '13.5s', delay: '-10s', drift: '-22px', opacity: 0.75 },
  { left: '44%', size: 3, dur: '10.5s', delay: '-5s', drift: '12px', opacity: 0.7 },
  { left: '49%', size: 5, dur: '15s', delay: '-8s', drift: '-18px', opacity: 0.8 },
  { left: '54%', size: 3, dur: '11.5s', delay: '-2.5s', drift: '20px', opacity: 0.65 },
  { left: '59%', size: 3.5, dur: '12s', delay: '-6.5s', drift: '-12px', opacity: 0.75 },
  { left: '64%', size: 2.5, dur: '9.2s', delay: '-1.5s', drift: '15px', opacity: 0.6 },
  { left: '69%', size: 4.5, dur: '14.2s', delay: '-11s', drift: '-20px', opacity: 0.8 },
  { left: '74%', size: 3, dur: '10.8s', delay: '-4.2s', drift: '18px', opacity: 0.65 },
  { left: '79%', size: 4, dur: '13.2s', delay: '-7.8s', drift: '-15px', opacity: 0.75 },
  { left: '84%', size: 2.5, dur: '9.8s', delay: '-3.4s', drift: '14px', opacity: 0.55 },
  { left: '89%', size: 4, dur: '12.8s', delay: '-9.2s', drift: '-18px', opacity: 0.75 },
  { left: '94%', size: 3.5, dur: '11.2s', delay: '-5.6s', drift: '16px', opacity: 0.7 },
  { left: '97%', size: 3, dur: '10.2s', delay: '-2.8s', drift: '-12px', opacity: 0.65 },
];

export function SnowfallOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-[52px] bottom-0 z-[15] overflow-hidden"
    >
      {/* Falling Snowflakes */}
      {FLAKES.map((f, idx) => (
        <span
          key={idx}
          className="snowflake-dot absolute top-0 rounded-full bg-white dark:bg-sky-100 shadow-[0_0_6px_rgba(255,255,255,0.85)]"
          style={
            {
              left: f.left,
              width: `${f.size}px`,
              height: `${f.size}px`,
              opacity: f.opacity,
              '--snow-dur': f.dur,
              '--snow-delay': f.delay,
              '--snow-drift': f.drift,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Thin Snow Drift / Gumpalan Salju Tipis di Bawah */}
      <svg
        viewBox="0 0 1440 28"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-[18px] text-white/80 dark:text-sky-100/15"
      >
        <path
          fill="currentColor"
          d="M0,18 C120,6 240,22 360,14 C480,6 600,20 720,13 C840,6 960,21 1080,14 C1200,7 1320,19 1440,12 L1440,28 L0,28 Z"
        />
      </svg>
    </div>
  );
}
