import React from 'react';

interface LeafPalette {
  lightHalf: string;
  darkHalf: string;
  stroke: string;
}

interface FallingLeafSpec {
  left: string;
  size: number;
  dur: string;
  delay: string;
  sway: string;
  rotStart: string;
  opacity: number;
  palette: LeafPalette;
}

interface PiledLeafSpec {
  left: string;
  bottom: number;
  size: number;
  rotate: number;
  opacity: number;
  zIndex: number;
  palette: LeafPalette;
}

/**
 * Custom serrated Maple Leaf SVG matching the reference illustration:
 * - Two-tone split shading (brighter left half, deeper right half along central vein)
 * - Bold warm-brown outline, branching veins, and curved bottom-left stem
 */
function AutumnLeafSvg({
  size,
  palette,
  className,
  style,
}: {
  size: number;
  palette: LeafPalette;
  className?: string;
  style?: React.CSSProperties;
}) {
  const leafPath =
    'M39.5 4.5 C38.5 8 36 10.5 34 11.2 L32 10 L30.8 14.5 C29.5 14 28 12.8 27.2 11.8 L25.6 22.5 C23.8 21.8 21.5 19.5 20.5 16 L18.5 17.5 L17.2 14.5 L11.2 11.2 C11.8 14.5 11.4 17.5 10.2 19.8 L12.8 21.5 L8.2 23.2 L10.5 26.8 L7.5 28.5 C10.5 31.2 12.2 33.8 12.8 35.8 L9.2 37.2 L3.5 36.2 C6.2 39.8 9.2 42.5 12.5 44.5 L11.5 46.8 L16.2 47.2 C16.5 49.5 15.8 52 14.8 54 C18.5 54 22.5 53 26.5 50.8 L25.2 48.5 L26.5 48.2 C29.2 53.5 33.2 57.5 36.8 60 L37.8 56.8 L41.5 55.2 L40.2 52.8 C44.8 54.5 49.2 55 53.5 54.8 C51 52.2 48.8 49.2 47.8 45.8 L51.5 44.2 L48.5 41.2 L52.5 38.8 C50.5 36.5 49.8 33.5 50.5 30.8 L55.2 29.8 L60.8 24.5 C57.2 25.2 53.8 25 50.8 23.8 L51.5 21.5 L47.5 21.2 L47.2 19.2 C44.5 20.5 41.8 21.2 39.5 21.2 L42.5 17.2 L45.5 15.5 C43.2 14.8 41.2 13 40.5 10.2 L41.8 8.8 L39.5 4.5 Z';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
    >
      {/* Subtle sticker-like soft outer halo */}
      <path
        d={leafPath}
        stroke="rgba(255,255,255,0.65)"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Base bright half fill */}
      <path d={leafPath} fill={palette.lightHalf} />
      {/* Right half deeper split shading along central vein */}
      <path
        d="M39.5 4.5 L26.5 48.2 C29.2 53.5 33.2 57.5 36.8 60 L37.8 56.8 L41.5 55.2 L40.2 52.8 C44.8 54.5 49.2 55 53.5 54.8 C51 52.2 48.8 49.2 47.8 45.8 L51.5 44.2 L48.5 41.2 L52.5 38.8 C50.5 36.5 49.8 33.5 50.5 30.8 L55.2 29.8 L60.8 24.5 C57.2 25.2 53.8 25 50.8 23.8 L51.5 21.5 L47.5 21.2 L47.2 19.2 C44.5 20.5 41.8 21.2 39.5 21.2 L42.5 17.2 L45.5 15.5 C43.2 14.8 41.2 13 40.5 10.2 L41.8 8.8 L39.5 4.5 Z"
        fill={palette.darkHalf}
      />
      {/* Bold warm-brown leaf outline */}
      <path
        d={leafPath}
        stroke={palette.stroke}
        strokeWidth="1.9"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Curved bottom-left stem */}
      <path
        d="M26.5 48.2 C24.2 52.5 21.8 56.8 18.8 60.5"
        stroke={palette.stroke}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Main central & radiating lobe veins */}
      <path
        d="M26.5 48.2 L39.2 7.5 M26.5 48.2 L12.2 13.5 M26.5 48.2 L5.5 36.8 M26.5 48.2 L58.2 25.2 M26.5 48.2 L51.2 53.8"
        stroke={palette.stroke}
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* Delicate secondary veinlets */}
      <path
        d="M34.5 22.5 L30.8 17.5 M36.2 17.5 L40.5 14.5 M31.5 31.8 L26.2 27.5 M32.8 27.5 L37.8 24.2 M18.5 28.8 L13.8 26.2 M20.5 33.5 L21.8 28.2 M15.5 42.2 L11.5 40.2 M41.2 37.2 L38.5 32.5 M46.5 33.5 L49.5 35.2 M39.2 50.8 L42.5 47.8"
        stroke={palette.stroke}
        strokeOpacity="0.72"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Primary palette matches the reference golden-amber / orange maple leaf, with subtle warm autumn variants
const AUTUMN_PALETTES: LeafPalette[] = [
  { lightHalf: '#F5B041', darkHalf: '#EA8C28', stroke: '#9C4A08' }, // Reference Golden-Orange
  { lightHalf: '#F8C44D', darkHalf: '#E69222', stroke: '#944406' }, // Bright Amber
  { lightHalf: '#EE8F35', darkHalf: '#D4621C', stroke: '#883407' }, // Warm Burnt Orange
  { lightHalf: '#F3A83B', darkHalf: '#DF7820', stroke: '#8E3E08' }, // Classic Maple
];

const FALLING_LEAVES: FallingLeafSpec[] = [
  { left: '5%', size: 22, dur: '11.8s', delay: '-2s', sway: '34px', rotStart: '-16deg', opacity: 0.9, palette: AUTUMN_PALETTES[0] },
  { left: '11%', size: 26, dur: '14.2s', delay: '-7.5s', sway: '-38px', rotStart: '18deg', opacity: 0.92, palette: AUTUMN_PALETTES[1] },
  { left: '17%', size: 20, dur: '10.6s', delay: '-4.2s', sway: '28px', rotStart: '-8deg', opacity: 0.84, palette: AUTUMN_PALETTES[2] },
  { left: '24%', size: 27, dur: '15.0s', delay: '-10.5s', sway: '-32px', rotStart: '24deg', opacity: 0.9, palette: AUTUMN_PALETTES[3] },
  { left: '31%', size: 22, dur: '12.5s', delay: '-1.8s', sway: '40px', rotStart: '-22deg', opacity: 0.88, palette: AUTUMN_PALETTES[0] },
  { left: '38%', size: 25, dur: '13.6s', delay: '-8.4s', sway: '-30px', rotStart: '14deg', opacity: 0.9, palette: AUTUMN_PALETTES[1] },
  { left: '45%', size: 21, dur: '11.2s', delay: '-5.5s', sway: '32px', rotStart: '-12deg', opacity: 0.85, palette: AUTUMN_PALETTES[2] },
  { left: '52%', size: 28, dur: '14.6s', delay: '-11.2s', sway: '-42px', rotStart: '20deg', opacity: 0.92, palette: AUTUMN_PALETTES[0] },
  { left: '59%', size: 22, dur: '12.1s', delay: '-3.3s', sway: '30px', rotStart: '-18deg', opacity: 0.86, palette: AUTUMN_PALETTES[3] },
  { left: '66%', size: 25, dur: '13.9s', delay: '-6.7s', sway: '-34px', rotStart: '12deg', opacity: 0.9, palette: AUTUMN_PALETTES[1] },
  { left: '73%', size: 20, dur: '10.9s', delay: '-9.1s', sway: '36px', rotStart: '-24deg', opacity: 0.84, palette: AUTUMN_PALETTES[2] },
  { left: '80%', size: 27, dur: '15.4s', delay: '-4.8s', sway: '-38px', rotStart: '16deg', opacity: 0.92, palette: AUTUMN_PALETTES[0] },
  { left: '87%', size: 23, dur: '12.8s', delay: '-7.9s', sway: '28px', rotStart: '-10deg', opacity: 0.88, palette: AUTUMN_PALETTES[3] },
  { left: '93%', size: 25, dur: '14.0s', delay: '-2.6s', sway: '-32px', rotStart: '22deg', opacity: 0.9, palette: AUTUMN_PALETTES[1] },
];

// Multi-layered overlapping leaves piled along the bottom edge
const PILED_LEAVES: PiledLeafSpec[] = Array.from({ length: 40 }, (_, i) => {
  const layer = i % 3; // 0 = back, 1 = middle, 2 = front
  const palette = AUTUMN_PALETTES[(i * 3 + layer) % AUTUMN_PALETTES.length];
  const leftPct = ((i / 39) * 102 - 1).toFixed(2);
  const rotatePool = [-54, -28, 16, 42, -40, 26, -14, 58, -62, 34];
  const sizePool = [26, 30, 28, 32, 27, 31, 29];
  return {
    left: `${leftPct}%`,
    bottom: layer === 0 ? 4 : layer === 1 ? -1 : -6,
    size: sizePool[i % sizePool.length],
    rotate: rotatePool[(i + layer * 3) % rotatePool.length],
    opacity: layer === 0 ? 0.78 : layer === 1 ? 0.9 : 0.98,
    zIndex: layer + 1,
    palette,
  };
});

export function AutumnOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-[52px] bottom-0 z-[15] overflow-hidden"
    >
      {/* Falling Autumn Leaves with Wind Sway */}
      {FALLING_LEAVES.map((leaf, idx) => (
        <span
          key={idx}
          className="autumn-leaf absolute top-0"
          style={
            {
              left: leaf.left,
              '--leaf-dur': leaf.dur,
              '--leaf-delay': leaf.delay,
              '--leaf-sway': leaf.sway,
              '--leaf-rot-start': leaf.rotStart,
              '--leaf-opacity': leaf.opacity,
            } as React.CSSProperties
          }
        >
          <AutumnLeafSvg
            size={leaf.size}
            palette={leaf.palette}
            className="drop-shadow-[0_2px_4px_rgba(124,45,18,0.18)]"
          />
        </span>
      ))}

      {/* Multi-layered Pile of Autumn Leaves at the Bottom */}
      <div className="absolute bottom-0 inset-x-0 h-[36px] overflow-hidden">
        <div className="absolute bottom-0 inset-x-0 h-3 bg-gradient-to-t from-amber-900/15 via-orange-800/5 to-transparent dark:from-amber-950/35" />

        {PILED_LEAVES.map((leaf, idx) => (
          <div
            key={idx}
            className="absolute"
            style={{
              left: leaf.left,
              bottom: `${leaf.bottom}px`,
              zIndex: leaf.zIndex,
              opacity: leaf.opacity,
              transform: `translateX(-50%) rotate(${leaf.rotate}deg)`,
            }}
          >
            <AutumnLeafSvg
              size={leaf.size}
              palette={leaf.palette}
              className="drop-shadow-[0_1px_2px_rgba(67,20,7,0.22)]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
