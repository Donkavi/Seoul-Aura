"use client";

/**
 * A string of twinkling bulbs hanging from the bottom edge of the header.
 * Each cell carries its own bit of sagging wire, so the string tiles to any
 * width; the container clips whatever overflows.
 */

const CELL = 48;
const CELLS = 64; // 64 × 48px covers screens up to ~3000px wide

export default function HolidayLights({ colors }: { colors: string[] }) {
  const palette = colors.length ? colors : ["#F5C344"];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-full h-7 overflow-hidden"
    >
      <div className="flex">
        {Array.from({ length: CELLS }, (_, i) => {
          const color = palette[i % palette.length];
          return (
            <div key={i} className="relative shrink-0" style={{ width: CELL, height: 28 }}>
              <svg width={CELL} height={12} className="absolute inset-x-0 top-0">
                <path d={`M0 1 Q${CELL / 2} 15 ${CELL} 1`} fill="none" stroke="#3F3F46" strokeWidth={1.25} />
              </svg>
              {/* Bulb hangs from the lowest point of the wire, y ≈ 8 */}
              <span
                className="absolute left-1/2 -translate-x-1/2 bg-ink-600 rounded-[1px]"
                style={{ top: 6, width: 4, height: 4 }}
              />
              <span
                className="seasonal-bulb absolute left-1/2 -translate-x-1/2 rounded-full"
                style={{
                  top: 9,
                  width: 7,
                  height: 11,
                  background: color,
                  boxShadow: `0 0 6px 1px ${color}, 0 0 14px 2px ${color}66`,
                  animationDelay: `${(i * 0.37) % 2.4}s`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
