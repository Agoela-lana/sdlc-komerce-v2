import React from "react";
import { spring } from "remotion";
import { KOMERCE_COLORS } from "../theme";

const CHECKLIST_ITEMS = [
  { id: "plan", label: "Plan Sprint Scope", isFinal: false },
  { id: "specs", label: "Review UI/UX Specs", isFinal: false },
  { id: "qa", label: "Run QA & Testing", isFinal: false },
  { id: "deploy", label: "Deploy to Prod", isFinal: true },
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const Scene1Checklist: React.FC<{
  frame: number;
  fps: number;
  isDark: boolean;
  checklistOpen: number;
}> = ({ frame, fps, isDark, checklistOpen }) => (
  <div
    style={{
      position: "absolute",
      width: 760,
      translate: `0px ${lerp(90, -70, checklistOpen)}px`,
      opacity: clamp01(checklistOpen * 1.4),
    }}
  >
    {CHECKLIST_ITEMS.map((item, idx) => {
      const rowProgress = spring({
        frame: frame - (99 + idx * 7),
        fps,
        config: { damping: 20, stiffness: 210, mass: 0.9 },
      });
      return (
        <div
          key={item.id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 32,
            padding: "36px 24px",
            borderBottom:
              idx < CHECKLIST_ITEMS.length - 1
                ? `2px solid ${isDark ? "rgba(255, 255, 255, 0.10)" : KOMERCE_COLORS.divider}`
                : "none",
            opacity: clamp01(rowProgress * 1.25),
            translate: `0px ${lerp(52, 0, rowProgress)}px`,
          }}
        >
          {item.isFinal ? (
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: isDark ? "rgba(249, 101, 40, 0.18)" : KOMERCE_COLORS.brandHalo,
                border: isDark ? "1px solid rgba(249, 101, 40, 0.35)" : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M14.5 4.5C17.8 4.2 19.8 4.2 19.8 4.2C19.8 4.2 19.8 6.2 19.5 9.5C19.1 13.1 16.5 16.2 13.5 17.8L10.2 14.5C11.8 11.5 14.9 8.9 14.5 4.5Z"
                  fill={isDark ? KOMERCE_COLORS.brandBright : KOMERCE_COLORS.brandPrimary}
                />
                <path
                  d="M10.2 14.5L6.5 10.8C7.8 8.3 10.6 5.2 14.5 4.5L19.5 9.5C18.8 13.4 15.7 16.2 13.2 17.5L10.2 14.5Z"
                  stroke={isDark ? KOMERCE_COLORS.brandBright : KOMERCE_COLORS.brandPrimary}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M6.2 17.8C6.2 16 7.7 14.5 9.5 14.5C9.5 16.3 8 17.8 6.2 17.8Z"
                  fill={isDark ? KOMERCE_COLORS.brandSparkle : KOMERCE_COLORS.brandBright}
                />
                <circle cx="15" cy="9" r="1.6" fill="#FFFFFF" />
              </svg>
            </div>
          ) : (
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                border: `3px dashed ${isDark ? "rgba(255, 255, 255, 0.34)" : KOMERCE_COLORS.checkboxStroke}`,
                flexShrink: 0,
              }}
            />
          )}
          <span
            style={{
              fontSize: 44,
              fontWeight: 600,
              color: isDark ? "#F4F5F8" : KOMERCE_COLORS.inkPrimary,
              letterSpacing: "-0.025em",
            }}
          >
            {item.label}
          </span>
        </div>
      );
    })}
  </div>
);
