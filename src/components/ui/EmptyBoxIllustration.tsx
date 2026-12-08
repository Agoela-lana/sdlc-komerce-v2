import React from 'react';
import { cn } from '../../lib/utils';

/**
 * Animated monochrome grey box illustration matching the clean line-art + circular backdrop
 * style using only existing theme CSS color tokens (no custom brand colors).
 */
export function EmptyBoxIllustration({
  className,
  size = 'md',
}: {
  className?: string;
  size?: 'sm' | 'md';
}) {
  const dims = size === 'sm' ? 'w-24 h-24' : 'w-28 h-28';

  return (
    <div
      className={cn('relative inline-flex items-center justify-center select-none', dims, className)}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 128 128"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        {/* Soft circular grey backdrop (uses existing surface-secondary token) */}
        <circle
          cx="64"
          cy="64"
          r="46"
          style={{ fill: 'var(--bg-surface-secondary)' }}
        />

        {/* Two 4-point sparkles outside the main object (like reference) */}
        <g className="empty-box-mote">
          {/* Top-left 4-point sparkle */}
          <path
            d="M19 52C21.5 52 22.8 50.7 22.8 48.2C22.8 50.7 24.1 52 26.6 52C24.1 52 22.8 53.3 22.8 55.8C22.8 53.3 21.5 52 19 52Z"
            strokeWidth="1.5"
            strokeLinejoin="round"
            style={{
              fill: 'var(--bg-surface)',
              stroke: 'var(--label-tertiary)',
            }}
          />
          {/* Bottom-right 4-point sparkle */}
          <path
            d="M101 86C103 86 104 85 104 83C104 85 105 86 107 86C105 86 104 87 104 89C104 87 103 86 101 86Z"
            strokeWidth="1.5"
            strokeLinejoin="round"
            style={{
              fill: 'var(--bg-surface)',
              stroke: 'var(--label-tertiary)',
            }}
          />
        </g>

        {/* Ground shadow */}
        <ellipse
          cx="64"
          cy="101"
          rx="27"
          ry="4.5"
          className="empty-box-shadow"
          style={{ fill: 'var(--bg-surface-tertiary)' }}
        />

        {/* Floating Visual Box Group (clean line-art with existing tokens) */}
        <g className="empty-box-float" transform="rotate(-4 64 64)">
          {/* Back inner wall of box */}
          <path
            d="M34 45L64 35L94 45V60L64 70L34 60V45Z"
            strokeWidth="1.75"
            strokeLinejoin="round"
            style={{
              fill: 'var(--bg-surface-tertiary)',
              stroke: 'var(--label-secondary)',
            }}
          />

          {/* Left back open flap */}
          <path
            d="M34 45L24 36L52 27L64 35L34 45Z"
            strokeWidth="1.75"
            strokeLinejoin="round"
            style={{
              fill: 'var(--bg-surface)',
              stroke: 'var(--label-secondary)',
            }}
          />

          {/* Right back open flap */}
          <path
            d="M94 45L104 36L76 27L64 35L94 45Z"
            strokeWidth="1.75"
            strokeLinejoin="round"
            style={{
              fill: 'var(--bg-surface-secondary)',
              stroke: 'var(--label-secondary)',
            }}
          />

          {/* Main Front Box Body */}
          <rect
            x="33"
            y="45"
            width="62"
            height="43"
            rx="7"
            strokeWidth="1.85"
            style={{
              fill: 'var(--bg-surface)',
              stroke: 'var(--label-secondary)',
            }}
          />

          {/* Subtle right-side shading inside box */}
          <path
            d="M84 46H88C91.3 46 94 48.7 94 52V81C94 84.3 91.3 87 88 87H84V46Z"
            style={{ fill: 'var(--bg-surface-secondary)' }}
          />

          {/* Inner Note / Emotion Card on the front of the box (matching reference's curled card character) */}
          <g transform="translate(0, 1)">
            <rect
              x="44"
              y="52"
              width="38"
              height="27"
              rx="4.5"
              strokeWidth="1.6"
              style={{
                fill: 'var(--bg-surface)',
                stroke: 'var(--label-secondary)',
              }}
            />

            {/* Left X eye */}
            <path
              d="M52.5 59.5L56.5 63.5M56.5 59.5L52.5 63.5"
              strokeWidth="1.65"
              strokeLinecap="round"
              style={{ stroke: 'var(--label-secondary)' }}
            />
            {/* Right X eye */}
            <path
              d="M69.5 59.5L73.5 63.5M73.5 59.5L69.5 63.5"
              strokeWidth="1.65"
              strokeLinecap="round"
              style={{ stroke: 'var(--label-secondary)' }}
            />

            {/* Straight mouth + cute little tongue out (matching reference) */}
            <path
              d="M57 68.5H69"
              strokeWidth="1.65"
              strokeLinecap="round"
              style={{ stroke: 'var(--label-secondary)' }}
            />
            <path
              d="M62.5 68.5V71.2C62.5 72.4 63.4 73.3 64.6 73.3C65.8 73.3 66.7 72.4 66.7 71.2V68.5"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                fill: 'var(--bg-surface-secondary)',
                stroke: 'var(--label-secondary)',
              }}
            />

            {/* Curled bottom edge of the note */}
            <path
              d="M44 76C44 74.3 45.3 73 47 73H79C80.7 73 82 74.3 82 76V77.5C82 79.4 80.4 81 78.5 81H47.5C45.6 81 44 79.4 44 77.5V76Z"
              strokeWidth="1.5"
              style={{
                fill: 'var(--bg-surface-secondary)',
                stroke: 'var(--label-secondary)',
              }}
            />
          </g>

          {/* Left front open flap */}
          <path
            d="M33 48L22 53L26 60L36 55L33 48Z"
            strokeWidth="1.75"
            strokeLinejoin="round"
            style={{
              fill: 'var(--bg-surface)',
              stroke: 'var(--label-secondary)',
            }}
          />
          {/* Right front open flap */}
          <path
            d="M95 48L106 53L102 60L92 55L95 48Z"
            strokeWidth="1.75"
            strokeLinejoin="round"
            style={{
              fill: 'var(--bg-surface-secondary)',
              stroke: 'var(--label-secondary)',
            }}
          />
        </g>
      </svg>
    </div>
  );
}
