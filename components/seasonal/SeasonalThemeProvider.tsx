"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  SEASONAL_PRESETS,
  getPreset,
  isSeasonalThemeActive,
  normalizeSeasonalTheme,
  type SeasonalPreset,
  type SeasonalThemeSettings,
} from "@/lib/seasonalThemes";

/** Visitors can switch the motion off for themselves; remembered per browser. */
const MUTE_KEY = "seasonal-effects-muted";

interface SeasonalThemeValue {
  /** True when the admin has the theme on and today is inside its date window. */
  active: boolean;
  theme: SeasonalThemeSettings;
  preset: SeasonalPreset;
  /** Visitor turned the moving effects off (snow etc.). Lights and bar stay. */
  muted: boolean;
  setMuted: (muted: boolean) => void;
  /** The OS asks for less motion; effects should not animate. */
  reducedMotion: boolean;
}

const SeasonalThemeContext = createContext<SeasonalThemeValue | null>(null);

export function SeasonalThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<SeasonalThemeSettings>(() => normalizeSeasonalTheme(null));
  const [muted, setMutedState] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    // ?seasonPreview=<preset id> shows that theme on this page view only, ignoring
    // the on/off switch and dates, so it can be checked before it is saved.
    const previewId = new URLSearchParams(window.location.search).get("seasonPreview");
    const preview = SEASONAL_PRESETS.some((p) => p.id === previewId) ? previewId : null;

    const apply = (raw: unknown) => {
      const saved = normalizeSeasonalTheme(raw);
      setTheme(preview ? { ...saved, enabled: true, preset: preview, startDate: "", endDate: "" } : saved);
    };
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => apply(data && !data.error ? data.seasonalTheme : null))
      .catch(() => apply(null));

    try {
      setMutedState(localStorage.getItem(MUTE_KEY) === "1");
    } catch {
      /* storage blocked: keep effects on */
    }

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const setMuted = useCallback((value: boolean) => {
    setMutedState(value);
    try {
      localStorage.setItem(MUTE_KEY, value ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, []);

  const active = isSeasonalThemeActive(theme);
  const preset = getPreset(theme.preset);

  // Lets CSS anywhere opt in with selectors like [data-season="christmas"].
  useEffect(() => {
    const root = document.documentElement;
    if (active) root.dataset.season = preset.id;
    else delete root.dataset.season;
    return () => {
      delete root.dataset.season;
    };
  }, [active, preset.id]);

  return (
    <SeasonalThemeContext.Provider value={{ active, theme, preset, muted, setMuted, reducedMotion }}>
      {children}
    </SeasonalThemeContext.Provider>
  );
}

export function useSeasonalTheme(): SeasonalThemeValue {
  const ctx = useContext(SeasonalThemeContext);
  if (!ctx) {
    // Outside the provider (e.g. admin pages) behave as if no theme is on.
    const theme = normalizeSeasonalTheme(null);
    return {
      active: false,
      theme,
      preset: getPreset(theme.preset),
      muted: false,
      setMuted: () => {},
      reducedMotion: false,
    };
  }
  return ctx;
}
