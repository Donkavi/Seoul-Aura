"use client";

import { useEffect, useState } from "react";
import type { FlyoverKind } from "@/lib/seasonalThemes";
import SantaSleigh from "./flyovers/SantaSleigh";

const SPRITES: Record<FlyoverKind, () => JSX.Element> = {
  santa: SantaSleigh,
};

/** Delay before the first pass, so visitors see it without waiting a full interval. */
const FIRST_PASS_MS = 4000;

/**
 * A character that crosses the screen left to right, then waits
 * `intervalSeconds` and comes back. Sits just under the falling particles so
 * snow drifts in front of it, and never catches the pointer.
 */
export default function Flyover({ kind, intervalSeconds }: { kind: FlyoverKind; intervalSeconds: number }) {
  // Changing the key remounts the element, which restarts its CSS animation.
  const [pass, setPass] = useState(0);
  const [flying, setFlying] = useState(false);
  const [duration, setDuration] = useState(14);

  useEffect(() => {
    if (flying) return;
    const wait = pass === 0 ? FIRST_PASS_MS : Math.max(10, intervalSeconds) * 1000;
    const timer = setTimeout(() => {
      // Roughly constant speed: ~8s across a phone, ~16s across a wide desktop.
      setDuration(Math.min(16, Math.max(8, window.innerWidth / 120)));
      setPass((n) => n + 1);
      setFlying(true);
    }, wait);
    return () => clearTimeout(timer);
  }, [flying, pass, intervalSeconds]);

  if (!flying) return null;
  const Sprite = SPRITES[kind];

  return (
    <div
      key={pass}
      aria-hidden="true"
      className="seasonal-fly pointer-events-none fixed left-0 top-[18vh] z-[44] w-[230px] sm:w-[380px]"
      style={{ animationDuration: `${duration}s` }}
      onAnimationEnd={(e) => {
        // Only the outer crossing ends; the inner arc and bob loop forever.
        if (e.target === e.currentTarget) setFlying(false);
      }}
    >
      <div className="seasonal-arc" style={{ animationDuration: `${duration / 2}s` }}>
        <div className="seasonal-bob">
          <Sprite />
        </div>
      </div>
    </div>
  );
}
