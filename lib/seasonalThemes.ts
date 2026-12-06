/**
 * Seasonal themes: festive decoration layered on top of the normal site.
 *
 * The base design is never edited. A theme only adds an overlay (falling
 * particles, header lights) and restyles the announcement bar, so switching
 * the theme off in Admin → Settings brings back the exact everyday look.
 *
 * Adding a new season is a data change: add an entry to SEASONAL_PRESETS and
 * it appears in the admin picker automatically.
 */

export type ParticleKind = "snow" | "hearts" | "confetti";
export type ParticleDensity = "light" | "medium" | "heavy";
/** Characters that can fly across the screen; drawn in components/seasonal/flyovers. */
export type FlyoverKind = "santa";

export interface SeasonalPreset {
  id: string;
  label: string;
  emoji: string;
  description: string;
  particles: {
    kind: ParticleKind;
    colors: string[];
  };
  /** Bulb colours for the string of lights under the header. */
  lightColors: string[];
  /** CSS background for the announcement bar while the theme is on. */
  announcementBackground: string;
  /** Glyph shown either side of the announcement text. */
  announcementIcon: string;
  /**
   * Put in front of the store's normal announcement when the admin leaves the
   * seasonal message blank, so no promotion is ever invented on their behalf.
   */
  greeting: string;
  /** Optional character that crosses the screen now and then. */
  flyover?: {
    kind: FlyoverKind;
    label: string;
  };
}

export const SEASONAL_PRESETS: SeasonalPreset[] = [
  {
    id: "christmas",
    label: "Christmas",
    emoji: "🎄",
    description: "Falling snow, twinkling lights and a festive red and green bar.",
    particles: { kind: "snow", colors: ["#FFFFFF", "#F1F5FF", "#E3ECFF"] },
    lightColors: ["#E5484D", "#F5C344", "#30A46C", "#3E8EF7", "#F4799A"],
    announcementBackground: "linear-gradient(90deg, #8C1637 0%, #B02249 30%, #1F6B45 70%, #8C1637 100%)",
    announcementIcon: "❄",
    greeting: "MERRY CHRISTMAS",
    flyover: { kind: "santa", label: "Santa's sleigh" },
  },
  {
    id: "new-year",
    label: "New Year",
    emoji: "🎆",
    description: "Gold and rose confetti with warm sparkle lights.",
    particles: { kind: "confetti", colors: ["#FBBF24", "#F59E0B", "#F4799A", "#FFFFFF", "#D4375E"] },
    lightColors: ["#FBBF24", "#F59E0B", "#F4799A"],
    announcementBackground: "linear-gradient(90deg, #171717 0%, #404040 50%, #171717 100%)",
    announcementIcon: "✦",
    greeting: "HAPPY NEW YEAR",
  },
  {
    id: "valentine",
    label: "Valentine's",
    emoji: "💕",
    description: "Drifting rose hearts in the brand's own pinks.",
    particles: { kind: "hearts", colors: ["#F4799A", "#E8527A", "#FFA0B8", "#D4375E"] },
    lightColors: ["#E8527A", "#FFA0B8", "#D4375E"],
    announcementBackground: "linear-gradient(90deg, #E8527A 0%, #B02249 50%, #E8527A 100%)",
    announcementIcon: "♥",
    greeting: "HAPPY VALENTINE'S DAY",
  },
];

export interface SeasonalThemeSettings {
  enabled: boolean;
  preset: string;
  particles: boolean;
  density: ParticleDensity;
  lights: boolean;
  announcement: boolean;
  message: string;
  /** Show the preset's flyover character, if it has one. */
  flyover: boolean;
  /** Seconds between flyovers. */
  flyoverInterval: number;
  /** Optional window, as YYYY-MM-DD. Blank means no limit on that side. */
  startDate: string;
  endDate: string;
}

export const FLYOVER_INTERVALS = [
  { seconds: 30, label: "Every 30 seconds" },
  { seconds: 60, label: "Every minute" },
  { seconds: 120, label: "Every 2 minutes" },
  { seconds: 300, label: "Every 5 minutes" },
  { seconds: 600, label: "Every 10 minutes" },
];

export const DEFAULT_SEASONAL_THEME: SeasonalThemeSettings = {
  enabled: false,
  preset: "christmas",
  particles: true,
  density: "medium",
  lights: true,
  announcement: true,
  message: "",
  flyover: true,
  flyoverInterval: 60,
  startDate: "",
  endDate: "",
};

export function getPreset(id: string | undefined): SeasonalPreset {
  return SEASONAL_PRESETS.find((p) => p.id === id) ?? SEASONAL_PRESETS[0];
}

/** Fills any field missing from stored settings, e.g. documents saved before the theme existed. */
export function normalizeSeasonalTheme(raw: unknown): SeasonalThemeSettings {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<SeasonalThemeSettings>;
  return { ...DEFAULT_SEASONAL_THEME, ...value };
}

/**
 * Whether the theme should show right now: switched on, and today falls inside
 * the optional date window. Dates compare as local calendar days, so an end
 * date of 2026-12-31 keeps the theme on for the whole of the 31st.
 */
export function isSeasonalThemeActive(theme: SeasonalThemeSettings, now = new Date()): boolean {
  if (!theme.enabled) return false;
  const pad = (n: number) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (theme.startDate && today < theme.startDate) return false;
  if (theme.endDate && today > theme.endDate) return false;
  return true;
}
