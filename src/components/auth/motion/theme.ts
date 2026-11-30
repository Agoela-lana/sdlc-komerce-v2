export type ThemeMode = "light" | "dark";

export const KOMERCE_COLORS = {
  // Exact brand vermilion orange-red sampled from Komerce SDLC logo (#D04618 / #CC3300)
  brandPrimary: "#D94314",
  brandBright: "#F96528",
  brandDeep: "#BC3008",
  brandDarkEmber: "#4D1506",
  brandHalo: "#FDECE6",
  brandSparkle: "#FFD6C4",

  // Neutrals — Light mode
  white: "#FFFFFF",
  inkPrimary: "#111216",
  inkSecondary: "#6B7280",
  divider: "#E6E8EE",
  checkboxStroke: "#C5C8D0",

  // Neutrals — OLED Dark mode (Scene 3)
  darkCanvas: "#08080A",
  darkCard: "#16161A",
  darkCardBorder: "#2B2B33",
  darkTile: "#25252B",
  darkTileText: "#D4D7DF",
  darkRemoveFill: "#4A231B",
  darkRemoveText: "#F29479",
};

export const TIMING = {
  fps: 60,
  durationInFrames: 598, // ~9.97s unified Komerce SDLC promo
  scene1Duration: 196, // Beats 1 & 2: Icon flip -> + pill -> checklist
  scene3Start: 194,
  scene3Duration: 84, // Beat 3: Dark task card + 2.5D props + click
  carouselStart: 272,
  carouselDuration: 152, // Beat 4: Snappy 8-stage upward SDLC carousel (Backlog -> Production)
  heroStart: 418,
  heroDuration: 180, // Beats 5 & 6: Kinetic flash -> Komerce SDLC Start Sprint hero pan
} as const;
