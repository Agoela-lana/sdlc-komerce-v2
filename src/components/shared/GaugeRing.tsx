export function GaugeRing({
  value,
  max = 100,
  size = 76,
  strokeWidth = 7,
  color = 'var(--sys-blue)',
  label,
  sublabel,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeVal = Number.isFinite(value) ? value : 0;
  const clamped = Math.max(0, Math.min(safeVal, safeMax));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / safeMax) * circ;

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div
        className="relative inline-flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--bg-surface-tertiary)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[15px] font-semibold tabular-nums text-label-primary leading-none">
            {label ?? `${Math.round(clamped)}`}
          </span>
          {sublabel && (
            <span className="text-[10px] text-label-tertiary mt-0.5">{sublabel}</span>
          )}
        </div>
      </div>
    </div>
  );
}
