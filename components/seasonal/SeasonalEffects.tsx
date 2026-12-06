"use client";

import ParticleCanvas from "./ParticleCanvas";
import Flyover from "./Flyover";
import { useSeasonalTheme } from "./SeasonalThemeProvider";

/**
 * The page-wide overlay for the active season: falling particles, plus a small
 * button so a visitor can stop the motion for themselves. Renders nothing when
 * no theme is on, so the everyday site is untouched.
 */
export default function SeasonalEffects() {
  const { active, theme, preset, muted, setMuted, reducedMotion } = useSeasonalTheme();

  // Visitors who ask the OS for less motion never get moving effects.
  if (!active || reducedMotion) return null;
  const showFlyover = theme.flyover && !!preset.flyover;
  if (!theme.particles && !showFlyover) return null;

  const label = muted ? `Turn ${preset.label} effects on` : `Turn ${preset.label} effects off`;

  return (
    <>
      {!muted && theme.particles && (
        <ParticleCanvas kind={preset.particles.kind} colors={preset.particles.colors} density={theme.density} />
      )}
      {!muted && showFlyover && preset.flyover && (
        <Flyover kind={preset.flyover.kind} intervalSeconds={theme.flyoverInterval} />
      )}
      <button
        type="button"
        onClick={() => setMuted(!muted)}
        aria-label={label}
        title={label}
        aria-pressed={!muted}
        className="fixed bottom-[88px] left-5 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-ink-100 bg-white/90 text-lg shadow-card backdrop-blur transition-all hover:scale-105 hover:shadow-card-hover"
      >
        <span className={muted ? "opacity-40 grayscale" : ""}>{preset.emoji}</span>
      </button>
    </>
  );
}
