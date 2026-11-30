import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { KOMERCE_COLORS, ThemeMode } from "../theme";

type StageItem = {
  id: string;
  label: string;
  badgeColor: string;
  renderIcon: () => React.ReactNode;
};

const STAGES: StageItem[] = [
  {
    id: "backlog",
    label: "Backlog",
    badgeColor: "#C8986E",
    renderIcon: () => (
      <svg
        width="38"
        height="38"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="4" y="6" width="20" height="4.5" rx="2" fill="#FFFFFF" />
        <rect
          x="5.5"
          y="12.5"
          width="17"
          height="4.2"
          rx="1.8"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <rect
          x="7.5"
          y="18.7"
          width="13"
          height="4"
          rx="1.8"
          fill="#FFFFFF"
          fillOpacity="0.82"
        />
      </svg>
    ),
  },
  {
    id: "request-design",
    label: "Request design",
    badgeColor: "#6BA3DB",
    renderIcon: () => (
      <svg
        width="36"
        height="36"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M6.5 5.5H17.5L22.5 10.5V22.5C22.5 23.3 21.8 24 21 24H6.5C5.7 24 5 23.3 5 22.5V7C5 6.2 5.7 5.5 6.5 5.5Z"
          fill="#FFFFFF"
          fillOpacity="0.26"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M17 5.5V11H22.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 15.5H18M9.5 19.2H14.8"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "process-design",
    label: "Process Design",
    badgeColor: "#9452E5",
    renderIcon: () => (
      <svg
        width="36"
        height="36"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M14 5L22 13L16 19L8 11L14 5Z"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M16 19L12.5 23.5L5.5 22.5L4.5 15.5L8 11"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="13.5" cy="14.5" r="2" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: "design-complete",
    label: "Design Complete",
    badgeColor: "#6CC074",
    renderIcon: () => (
      <svg
        width="36"
        height="36"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="14"
          cy="14"
          r="9.2"
          fill="#FFFFFF"
          fillOpacity="0.22"
          stroke="#FFFFFF"
          strokeWidth="2.2"
        />
        <path
          d="M9.8 14.3L12.7 17.2L18.6 11.2"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "start-sprint",
    label: "Start Sprint",
    badgeColor: KOMERCE_COLORS.brandPrimary,
    renderIcon: () => (
      <svg
        width="36"
        height="36"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M8.5 6.2C8.5 5.4 9.4 4.9 10.1 5.3L22.3 13.1C22.9 13.5 22.9 14.5 22.3 14.9L10.1 22.7C9.4 23.1 8.5 22.6 8.5 21.8V6.2Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },
  {
    id: "development",
    label: "Development",
    badgeColor: "#5386E4",
    renderIcon: () => (
      <svg
        width="38"
        height="38"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M10.2 9.2L5.2 14L10.2 18.8"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.8 9.2L22.8 14L17.8 18.8"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.4 7.5L12.6 20.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "testing",
    label: "Testing",
    badgeColor: "#D97F7B",
    renderIcon: () => (
      <svg
        width="36"
        height="36"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M10.5 5.5H17.5M12 5.5V11L6.8 19.6C6.1 20.7 6.9 22.2 8.2 22.2H19.8C21.1 22.2 21.9 20.7 21.2 19.6L16 11V5.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.4 17.5H18.6"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "production",
    label: "Production",
    badgeColor: "#33AE81",
    renderIcon: () => (
      <svg
        width="36"
        height="36"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M17.2 5.2C20.8 4.9 22.8 4.9 22.8 4.9C22.8 4.9 22.8 6.9 22.5 10.5C22 14.8 19.2 18.2 15.8 19.9L8.1 12.2C9.8 8.8 13.2 6 17.2 5.2Z"
          fill="#FFFFFF"
        />
        <circle cx="17.6" cy="10.4" r="2.1" fill="#33AE81" />
        <path
          d="M6.5 21.5C6.5 19 8.5 17 11 17C11 19.5 9 21.5 6.5 21.5Z"
          fill="#FFFFFF"
          fillOpacity="0.88"
        />
      </svg>
    ),
  },
];

const STAGE_COUNT = STAGES.length;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type SDLCStageCarouselProps = {
  mode?: ThemeMode;
};

export const SDLCStageCarousel: React.FC<SDLCStageCarouselProps> = ({
  mode = "light",
}) => {
  const isDark = mode === "dark";
  const frame = useCurrentFrame(); // Local frame: 0..152
  const { fps, durationInFrames } = useVideoConfig();

  // Snappy spring entrance from Scene 3
  const enterProgress = spring({
    frame: frame - 2,
    fps,
    config: { damping: 20, stiffness: 210, mass: 0.9 },
  });

  // Snappy smooth upward scroll from Backlog (0) through all 8 stages to Production (7)
  const scrollRaw = interpolate(frame, [8, durationInFrames - 18], [0, 7], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.32, 0.04, 0.2, 1),
  });
  const scrollPos = scrollRaw - 0.04 * Math.sin(scrollRaw * Math.PI * 2);

  // Snappy zoom-blur exit into Scene 5 ("Ship faster" -> Komerce SDLC Hero Pill)
  const exitProgress = interpolate(
    frame,
    [durationInFrames - 14, durationInFrames],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.76, 0, 0.24, 1),
    },
  );

  const stageScale =
    lerp(0.86, 1, enterProgress) * lerp(1, 1.18, exitProgress);
  const stageOpacity = clamp01(enterProgress * 1.5) * (1 - exitProgress);
  const stageBlur = exitProgress * 16;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "relative",
          width: 820,
          height: 920,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: `${stageScale}`,
          opacity: stageOpacity,
          filter: stageBlur > 0.2 ? `blur(${stageBlur}px)` : undefined,
        }}
      >
        {STAGES.map((stage, index) => {
          // Circular shortest signed distance so the 3D stack looks full above Backlog and below Production
          let d = (index - scrollPos) % STAGE_COUNT;
          if (d > STAGE_COUNT / 2) d -= STAGE_COUNT;
          if (d < -STAGE_COUNT / 2) d += STAGE_COUNT;

          const absD = Math.abs(d);
          if (absD > 3.75) {
            return null;
          }

          // Tapered cylindrical vertical spacing matching reference
          const translateY =
            128 * d - 8.2 * Math.sign(d) * Math.pow(absD, 1.92);

          // Progressive depth scale (1.00 -> 0.88 -> 0.79 -> 0.71)
          const scale = 1 / (1 + 0.13 * absD);

          // Smooth opacity falloff
          const opacity =
            absD <= 1
              ? lerp(1, 0.94, absD)
              : absD <= 2
                ? lerp(0.94, 0.76, absD - 1)
                : absD <= 3
                  ? lerp(0.76, 0.34, absD - 2)
                  : lerp(0.34, 0, clamp01((absD - 3) / 0.75));

          const focus = clamp01(1 - absD);
          const zIndex = Math.round(100 - absD * 20);

          const cardBgAlpha = lerp(0.86, 1, focus);
          const textGray = Math.round(lerp(96, 18, focus));
          const darkTextVal = Math.round(lerp(138, 248, focus));
          const shadowBlur = lerp(18, 48, focus);
          const shadowY = lerp(6, 18, focus);
          const shadowAlpha = lerp(0.05, 0.11, focus);
          const iconOpacity = lerp(0.58, 1, clamp01(1 - absD * 0.38));

          return (
            <div
              key={stage.id}
              style={{
                position: "absolute",
                width: 740,
                height: 164,
                borderRadius: 36,
                backgroundColor: isDark
                  ? `rgba(${Math.round(lerp(18, 28, focus))}, ${Math.round(lerp(19, 29, focus))}, ${Math.round(lerp(24, 37, focus))}, ${lerp(0.84, 0.98, focus)})`
                  : `rgba(255, 255, 255, ${cardBgAlpha})`,
                border: isDark
                  ? `1.5px solid rgba(255, 255, 255, ${lerp(0.06, 0.15, focus)})`
                  : `1.5px solid rgba(17, 18, 22, ${lerp(0.045, 0.06, focus)})`,
                boxShadow: isDark
                  ? `0px ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, ${lerp(0.45, 0.72, focus)}), inset 0px 1.5px 1px rgba(255, 255, 255, ${lerp(0.04, 0.12, focus)})`
                  : `0px ${shadowY}px ${shadowBlur}px rgba(17, 18, 22, ${shadowAlpha}), 0px 2px 8px rgba(17, 18, 22, 0.04)`,
                padding: "0px 46px",
                display: "flex",
                alignItems: "center",
                gap: 34,
                translate: `0px ${translateY}px`,
                scale: `${scale}`,
                opacity,
                zIndex,
              }}
            >
              {/* Colored Rounded-Square Icon Badge */}
              <div
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 21,
                  backgroundColor: stage.badgeColor,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  opacity: iconOpacity,
                  boxShadow:
                    focus > 0.2
                      ? `0px 8px ${isDark ? 24 : 18}px ${stage.badgeColor}${isDark ? "55" : "40"}`
                      : "none",
                }}
              >
                {stage.renderIcon()}
              </div>

              {/* Stage Title */}
              <span
                style={{
                  fontSize: 44,
                  fontWeight: focus > 0.5 ? 500 : 400,
                  color: isDark
                    ? `rgb(${darkTextVal}, ${darkTextVal}, ${Math.min(255, darkTextVal + 6)})`
                    : `rgb(${textGray}, ${textGray}, ${textGray + 4})`,
                  letterSpacing: "-0.02em",
                  whiteSpace: "nowrap",
                }}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
