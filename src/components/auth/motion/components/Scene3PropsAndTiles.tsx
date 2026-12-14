import React from "react";
import { KOMERCE_COLORS } from "../theme";

export const Scene3ActionTiles: React.FC = () => (
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 22 }}>
    <div
      style={{
        height: 168,
        borderRadius: 30,
        backgroundColor: KOMERCE_COLORS.darkTile,
        border: "1px solid rgba(255, 255, 255, 0.06)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
      }}
    >
      <svg width="42" height="42" viewBox="0 0 36 36" fill="none">
        <rect x="4" y="4" width="28" height="28" rx="8" stroke="#D4D7DF" strokeWidth="2.6" />
        <path d="M11.5 18.2L16 22.6L25 13.5" stroke="#D4D7DF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{ fontSize: 27, fontWeight: 500, color: KOMERCE_COLORS.darkTileText }}>
        Complete
      </span>
    </div>

    <div
      style={{
        height: 168,
        borderRadius: 30,
        backgroundColor: KOMERCE_COLORS.darkTile,
        border: "1px solid rgba(255, 255, 255, 0.06)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
      }}
    >
      <svg width="40" height="40" viewBox="0 0 36 36" fill="none">
        <path d="M22.8 7.6L28.4 13.2L12.6 29H7V23.4L22.8 7.6Z" stroke="#D4D7DF" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M19.5 11L25 16.5" stroke="#D4D7DF" strokeWidth="2.6" />
      </svg>
      <span style={{ fontSize: 27, fontWeight: 500, color: KOMERCE_COLORS.darkTileText }}>
        Edit
      </span>
    </div>

    <div
      style={{
        height: 168,
        borderRadius: 30,
        backgroundColor: KOMERCE_COLORS.darkRemoveFill,
        border: "1px solid rgba(242, 148, 121, 0.18)",
        boxShadow: "0px 10px 28px rgba(217, 67, 20, 0.16)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
      }}
    >
      <svg width="42" height="42" viewBox="0 0 36 36" fill="none">
        <path d="M13 8H28C30.2 8 32 9.8 32 12V24C32 26.2 30.2 28 28 28H13L5 18L13 8Z" stroke={KOMERCE_COLORS.darkRemoveText} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M17.5 14L24.5 22M24.5 14L17.5 22" stroke={KOMERCE_COLORS.darkRemoveText} strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <span style={{ fontSize: 27, fontWeight: 500, color: KOMERCE_COLORS.darkRemoveText }}>
        Remove
      </span>
    </div>
  </div>
);

export const Scene3FloatingProps: React.FC<{
  propsIn: number;
  propsExit: number;
  gentleBob: number;
}> = ({ propsIn, propsExit, gentleBob }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 44,
      marginTop: 72,
      opacity: Math.max(0, Math.min(1, propsIn)) * (1 - propsExit),
      translate: `0px ${(70 + (0 - 70) * propsIn) + propsExit * 130}px`,
      scale: `${0.85 + 0.15 * propsIn}`,
    }}
  >
    <div
      style={{
        width: 118,
        height: 118,
        borderRadius: 28,
        background: "linear-gradient(145deg, #2D2E38 0%, #191A22 100%)",
        border: "1.5px solid rgba(255,255,255,0.16)",
        boxShadow: "0px 20px 38px rgba(0,0,0,0.55)",
        padding: 18,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        rotate: "-12deg",
        translate: `0px ${-16 + gentleBob * 6}px`,
      }}
    >
      <div style={{ width: 44, height: 10, borderRadius: 99, backgroundColor: KOMERCE_COLORS.brandBright }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ width: "100%", height: 9, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.28)" }} />
        <div style={{ width: "72%", height: 9, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.16)" }} />
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <div style={{ width: 18, height: 18, borderRadius: 99, backgroundColor: "#FF9F7A" }} />
        <div style={{ width: 18, height: 18, borderRadius: 99, backgroundColor: "#7FA8FF" }} />
      </div>
    </div>

    <div
      style={{
        width: 114,
        height: 114,
        borderRadius: 30,
        background: "linear-gradient(145deg, #252630 0%, #14151B 100%)",
        border: "1.5px solid rgba(255,255,255,0.14)",
        boxShadow: "0px 22px 42px rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        rotate: "6deg",
        translate: `0px ${18 - gentleBob * 5}px`,
      }}
    >
      <svg width="54" height="54" viewBox="0 0 48 48" fill="none">
        <circle cx="14" cy="12" r="5" stroke={KOMERCE_COLORS.brandBright} strokeWidth="3.2" />
        <circle cx="14" cy="36" r="5" stroke="#FFFFFF" strokeWidth="3.2" />
        <circle cx="34" cy="24" r="5" stroke={KOMERCE_COLORS.brandSparkle} strokeWidth="3.2" />
        <path d="M14 17V31M19 14C25 14 29 18 29 24" stroke="rgba(255,255,255,0.72)" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    </div>

    <div
      style={{
        width: 114,
        height: 114,
        borderRadius: 9999,
        background: `linear-gradient(145deg, ${KOMERCE_COLORS.brandBright} 0%, ${KOMERCE_COLORS.brandDeep} 100%)`,
        border: "2px solid rgba(255, 214, 196, 0.45)",
        boxShadow: "0px 20px 44px rgba(217, 67, 20, 0.42), inset 0px 4px 10px rgba(255,255,255,0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        rotate: "-7deg",
        translate: `0px ${14 + gentleBob * 6}px`,
      }}
    >
      <svg width="52" height="52" viewBox="0 0 36 36" fill="none">
        <path d="M22 7C26.5 6.6 29 6.6 29 6.6C29 6.6 29 9.1 28.6 13.6C28 19 24.4 23.4 20 25.6L10.4 16C12.6 11.6 17 8 22 7Z" fill="#FFFFFF" />
        <circle cx="22.5" cy="13.5" r="2.8" fill={KOMERCE_COLORS.brandPrimary} />
        <path d="M9 27C9 23.8 11.4 21.4 14.6 21.4C14.6 24.6 12.2 27 9 27Z" fill="#FFD6C4" />
      </svg>
    </div>

    <div
      style={{
        width: 122,
        height: 102,
        borderRadius: 24,
        background: "linear-gradient(145deg, #F3F4F8 0%, #D4D8E4 100%)",
        border: "2px solid #FFFFFF",
        boxShadow: "0px 20px 40px rgba(0,0,0,0.55)",
        padding: 16,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: 8,
        rotate: "12deg",
        translate: `0px ${-16 - gentleBob * 5}px`,
      }}
    >
      {[36, 56, 44, 68].map((h, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: h,
            borderRadius: 6,
            backgroundColor: i === 3 ? KOMERCE_COLORS.brandPrimary : "#9BA3B8",
          }}
        />
      ))}
    </div>
  </div>
);
