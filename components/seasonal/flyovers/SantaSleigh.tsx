import { useId } from "react";

/**
 * Santa waving from his sleigh, pulled by two galloping reindeer, facing right,
 * with a trail of stardust behind. Original artwork, drawn in code so it stays
 * crisp at any size and weighs a few kilobytes.
 *
 * Moving parts carry the seasonal-* classes animated in app/globals.css:
 * reindeer legs gallop, Santa waves, his hat's pompom sways in the wind, the
 * lead reindeer's nose glows and the stardust shimmers.
 */

type Ids = Record<
  "sleigh" | "gold" | "coat" | "skin" | "fur" | "sack" | "trail" | "glow" | "nose" | "shine",
  string
>;

const url = (id: string) => `url(#${id})`;

/** A four-pointed twinkle star centred on (x, y). */
function Star({ x, y, r, delay }: { x: number; y: number; r: number; delay: number }) {
  const k = r * 0.28;
  return (
    <path
      className="seasonal-trail"
      style={{ animationDelay: `${delay}s` }}
      d={`M${x} ${y - r} L${x + k} ${y - k} L${x + r} ${y} L${x + k} ${y + k} L${x} ${y + r} L${x - k} ${y + k} L${x - r} ${y} L${x - k} ${y - k} Z`}
      fill="#FFE08A"
    />
  );
}

function Leg({ d, cls }: { d: string; cls: string }) {
  // The hoof sits at the path's end; both swing together from the hip.
  const end = d.trim().split(/\s+/).slice(-2).map(Number);
  return (
    <g className={cls}>
      <path d={d} stroke="#7A4A22" strokeWidth={4.2} strokeLinecap="round" fill="none" />
      <circle cx={end[0]} cy={end[1]} r={2.6} fill="#2B1A0E" />
    </g>
  );
}

function Reindeer({ x, y, lead, ids }: { x: number; y: number; lead?: boolean; ids: Ids }) {
  const dark = "#6B3E1F";
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* far legs, slightly darker for depth */}
      <g opacity={0.75}>
        <Leg cls="seasonal-leg-b" d="M-12 8 Q-14 18 -20 27" />
        <Leg cls="seasonal-leg-a" d="M12 8 Q14 18 20 27" />
      </g>

      {/* tail */}
      <path d="M-26 -4 C-34 -10 -36 -2 -30 2 Z" fill="#F6EBDD" />

      {/* body */}
      <path
        d="M-28 0 C-28 -12 -12 -14 4 -12 C18 -12 28 -8 28 2 C28 12 14 14 0 13 C-16 13 -28 10 -28 0 Z"
        fill={url(ids.fur)}
      />
      <ellipse cx={0} cy={7} rx={17} ry={4.5} fill="#D9AE80" opacity={0.85} />

      {/* neck, chest fluff and head */}
      <path d="M14 -6 C20 -18 27 -26 33 -29 L42 -23 C36 -18 31 -8 28 4 Z" fill={url(ids.fur)} />
      <path d="M24 -8 C28 -4 30 0 27 4 C25 0 23 -4 24 -8 Z" fill="#E9CFAE" />
      <path d="M33 -33 L25 -38 L34 -36 Z" fill={dark} />
      <ellipse cx={41} cy={-27} rx={10.5} ry={7} transform="rotate(-14 41 -27)" fill={url(ids.fur)} />
      <ellipse cx={50} cy={-24.5} rx={5.5} ry={4.2} fill="#C99467" />
      <circle cx={40.5} cy={-30} r={1.7} fill="#1C1C1E" />
      <circle cx={41.1} cy={-30.6} r={0.6} fill="#FFFFFF" />

      {/* antlers */}
      <path
        d="M36 -33 C33 -42 30 -46 25 -48 M31 -43 L26 -41 M33 -39 L35 -47 M41 -34 C42 -43 46 -48 51 -50 M44 -43 L49 -41 M43 -38 L40 -46"
        stroke={dark}
        strokeWidth={2.4}
        strokeLinecap="round"
        fill="none"
      />

      {/* nose; the lead reindeer's glows */}
      {lead && <circle className="seasonal-nose" cx={54.5} cy={-25.5} r={9} fill={url(ids.nose)} />}
      <circle cx={54.5} cy={-25.5} r={lead ? 3.6 : 2.4} fill={lead ? "#FF3B3F" : "#3B2412"} />
      {lead && <circle cx={53.4} cy={-26.6} r={1.1} fill="#FFFFFF" opacity={0.8} />}

      {/* harness with sleigh bells */}
      <path d="M-4 -12 C-8 0 -8 7 -4 13" stroke="#B02249" strokeWidth={4.5} fill="none" />
      <path d="M-6 -11 C-10 0 -10 7 -6 12" stroke="#F5C344" strokeWidth={1} fill="none" />
      <circle cx={-7} cy={-1} r={2.6} fill={url(ids.gold)} />
      <circle cx={-7.5} cy={6} r={2.6} fill={url(ids.gold)} />
      <path d="M21 -15 C26 -10 31 -12 33 -17" stroke="#B02249" strokeWidth={4} fill="none" strokeLinecap="round" />
      <circle cx={27} cy={-9.5} r={3} fill={url(ids.gold)} />

      {/* near legs */}
      <Leg cls="seasonal-leg-a" d="M-18 6 Q-26 16 -33 23" />
      <Leg cls="seasonal-leg-b" d="M16 6 Q23 15 31 20" />
    </g>
  );
}

export default function SantaSleigh() {
  const uid = useId().replace(/:/g, "");
  const ids: Ids = {
    sleigh: `${uid}sleigh`,
    gold: `${uid}gold`,
    coat: `${uid}coat`,
    skin: `${uid}skin`,
    fur: `${uid}fur`,
    sack: `${uid}sack`,
    trail: `${uid}trail`,
    glow: `${uid}glow`,
    nose: `${uid}nose`,
    shine: `${uid}shine`,
  };

  return (
    <svg viewBox="0 0 480 170" width="100%" height="100%" aria-hidden="true" overflow="visible">
      <defs>
        <linearGradient id={ids.sleigh} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EE3A50" />
          <stop offset="0.55" stopColor="#B5112B" />
          <stop offset="1" stopColor="#7A0A1C" />
        </linearGradient>
        <linearGradient id={ids.gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE9A8" />
          <stop offset="0.5" stopColor="#F5C344" />
          <stop offset="1" stopColor="#B9851C" />
        </linearGradient>
        <linearGradient id={ids.coat} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EE3B52" />
          <stop offset="1" stopColor="#A9122A" />
        </linearGradient>
        <radialGradient id={ids.skin} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#FCE0CC" />
          <stop offset="1" stopColor="#F0B08C" />
        </radialGradient>
        <linearGradient id={ids.fur} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B98149" />
          <stop offset="1" stopColor="#875226" />
        </linearGradient>
        <linearGradient id={ids.sack} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#B47D47" />
          <stop offset="1" stopColor="#6A421E" />
        </linearGradient>
        <linearGradient id={ids.trail} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFE08A" stopOpacity="0" />
          <stop offset="1" stopColor="#FFE08A" stopOpacity="1" />
        </linearGradient>
        <radialGradient id={ids.glow}>
          <stop offset="0" stopColor="#FFE08A" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFE08A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ids.nose}>
          <stop offset="0" stopColor="#FF5A5F" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FF5A5F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ids.shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* ── stardust trail ── */}
      <path
        className="seasonal-dust"
        d="M-20 128 C20 104 50 146 100 120"
        stroke={url(ids.trail)}
        strokeWidth={3.2}
        strokeDasharray="1 8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        className="seasonal-dust"
        d="M-10 146 C30 132 60 158 98 138"
        stroke={url(ids.trail)}
        strokeWidth={2}
        strokeDasharray="1 7"
        strokeLinecap="round"
        fill="none"
        style={{ animationDuration: "0.9s" }}
      />
      <Star x={18} y={112} r={5} delay={0} />
      <Star x={52} y={136} r={6.5} delay={0.25} />
      <Star x={78} y={110} r={4} delay={0.5} />
      <Star x={34} y={150} r={3.5} delay={0.7} />
      <Star x={90} y={146} r={5} delay={0.4} />

      {/* soft magic glow beneath the sleigh */}
      <ellipse cx={185} cy={152} rx={110} ry={16} fill={url(ids.glow)} />

      {/* ── reins (behind the reindeer) ── */}
      <path d="M266 88 Q292 80 316 94" stroke="#7A4A22" strokeWidth={1.6} fill="none" />
      <path d="M266 88 Q336 62 404 76" stroke="#7A4A22" strokeWidth={1.6} fill="none" />
      <path d="M338 92 Q370 92 396 80" stroke="#7A4A22" strokeWidth={1.4} fill="none" />

      <Reindeer x={318} y={106} ids={ids} />
      <Reindeer x={408} y={86} lead ids={ids} />

      {/* ── toy sack with presents ── */}
      <g transform="rotate(-12 135 44)">
        <rect x={126} y={34} width={18} height={18} rx={2} fill="#2F9E62" />
        <path d="M135 34 V52 M126 43 H144" stroke="#F5C344" strokeWidth={2.4} />
        <path d="M135 34 C130 28 127 31 131 34 M135 34 C140 28 143 31 139 34" stroke="#F5C344" strokeWidth={1.8} fill="none" />
      </g>
      <g transform="rotate(10 156 44)">
        <rect x={148} y={37} width={15} height={15} rx={2} fill="#3E8EF7" />
        <path d="M155.5 37 V52 M148 44.5 H163" stroke="#FFA0B8" strokeWidth={2.2} />
      </g>
      <path d="M166 58 L168 30 C168 21 179 21 179 30" stroke="#FFFFFF" strokeWidth={4.5} strokeLinecap="round" fill="none" />
      <path d="M166 58 L168 30 C168 21 179 21 179 30" stroke="#E5484D" strokeWidth={4.5} strokeDasharray="3 4" strokeLinecap="butt" fill="none" />
      <path d="M116 100 C106 72 124 50 146 50 C168 52 176 74 166 100 Z" fill={url(ids.sack)} />
      <path d="M126 58 C134 52 152 52 160 58" stroke="#4E2F12" strokeWidth={3.5} strokeLinecap="round" fill="none" />
      <path d="M128 70 C126 82 128 92 134 98" stroke="#FFFFFF" strokeOpacity={0.15} strokeWidth={4} fill="none" />

      {/* ── Santa ── */}
      {/* coat */}
      <path d="M164 102 C162 74 174 60 196 60 C218 60 230 74 228 102 Z" fill={url(ids.coat)} />
      <path d="M191 64 L201 64 L201 100 L191 100 Z" fill="#FFFFFF" />
      <path d="M174 64 C184 70 208 70 218 64 C214 60 178 60 174 64 Z" fill="#FFFFFF" />
      <rect x={164} y={88} width={64} height={8} fill="#1C1C1E" />
      <rect x={188} y={86} width={16} height={12} rx={1.5} fill="none" stroke={url(ids.gold)} strokeWidth={3} />

      {/* waving arm */}
      <g className="seasonal-wave" style={{ transformBox: "view-box", transformOrigin: "220px 72px" }}>
        <path d="M220 72 Q237 56 239 36" stroke={url(ids.coat)} strokeWidth={12} strokeLinecap="round" fill="none" />
        <ellipse cx={239} cy={38} rx={8} ry={5} fill="#FFFFFF" stroke="#E3E7EF" strokeWidth={1} />
        <circle cx={239} cy={28} r={7} fill="#1F7A4D" />
        <path d="M245 28 C249 25 248 21 244 23" stroke="#1F7A4D" strokeWidth={4} strokeLinecap="round" fill="none" />
      </g>

      {/* head */}
      <circle cx={196} cy={46} r={15.5} fill={url(ids.skin)} />
      <circle cx={187.5} cy={51} r={4} fill="#F59A8C" opacity={0.75} />
      <circle cx={208} cy={51} r={4} fill="#F59A8C" opacity={0.75} />
      <path d="M189 42.5 Q192 39.5 195 42.5 M200 42.5 Q203 39.5 206 42.5" stroke="#3B2412" strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <path d="M187 38 Q191 36 194 37.5 M201 37.5 Q204 36 208 38" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" fill="none" />

      {/* beard */}
      <path
        d="M179 45 C175 62 182 80 197 84 C212 80 218 62 214 45 C209 54 204 56 197 56 C189 56 184 54 179 45 Z"
        fill="#FFFFFF"
        stroke="#E3E7EF"
        strokeWidth={1}
      />
      <g fill="#FFFFFF" stroke="#E3E7EF" strokeWidth={1}>
        <circle cx={185} cy={73} r={6} />
        <circle cx={197} cy={79} r={7} />
        <circle cx={209} cy={73} r={6} />
        <circle cx={181} cy={62} r={5} />
        <circle cx={213} cy={62} r={5} />
      </g>
      <path d="M197 60 Q195 68 197 76" stroke="#E3E7EF" strokeWidth={1.2} fill="none" />
      <path
        d="M184 55 C188 50 196 52 197 55.5 C198 52 206 50 210 55 C205 60 199 58 197 57 C195 58 189 60 184 55 Z"
        fill="#FFFFFF"
        stroke="#E3E7EF"
        strokeWidth={1}
      />
      <circle cx={197.5} cy={50} r={3.4} fill="#EFA088" />

      {/* hat, its tip streaming back in the wind */}
      <path d="M180 36 C180 20 194 13 210 19 C216 23 216 30 214 36 Z" fill={url(ids.coat)} />
      <g className="seasonal-pompom" style={{ transformBox: "view-box", transformOrigin: "188px 22px" }}>
        <path d="M188 21 C176 16 160 20 151 33 C160 29 172 29 184 31 Z" fill={url(ids.coat)} />
        <circle cx={150} cy={35} r={6.5} fill="#FFFFFF" stroke="#E3E7EF" strokeWidth={1} />
      </g>
      <rect x={177} y={31} width={40} height={10} rx={5} fill="#FFFFFF" stroke="#E3E7EF" strokeWidth={1} />

      {/* ── sleigh ── */}
      <path
        d="M110 132 C96 132 90 116 94 100 C97 86 100 74 114 72 C126 71 132 80 130 92 L130 102 L236 102 C250 102 256 94 258 84 C262 94 263 114 253 124 C247 130 240 132 230 132 Z"
        fill={url(ids.sleigh)}
      />
      <path d="M100 100 C98 88 104 78 114 76 C108 82 106 92 108 102 Z" fill={url(ids.shine)} />
      <path d="M134 106 L236 106 C246 106 252 101 255 95" stroke={url(ids.shine)} strokeWidth={4} fill="none" />
      {/* gold filigree */}
      <path d="M100 108 C140 112 210 112 252 106" stroke={url(ids.gold)} strokeWidth={2.6} fill="none" />
      <path
        d="M140 122 C146 112 160 112 162 120 C163 126 154 127 154 121 M222 122 C216 112 202 112 200 120 C199 126 208 127 208 121"
        stroke={url(ids.gold)}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      <path d="M181 110 L184 117 L191 117 L185.5 121.5 L187.5 128.5 L181 124 L174.5 128.5 L176.5 121.5 L171 117 L178 117 Z" fill={url(ids.gold)} />
      <path d="M114 72 C104 72 100 82 106 86 C110 88 114 84 112 81" stroke={url(ids.gold)} strokeWidth={3} strokeLinecap="round" fill="none" />
      <path d="M258 84 C260 72 274 70 276 80 C278 88 268 92 264 86" stroke={url(ids.gold)} strokeWidth={3.4} strokeLinecap="round" fill="none" />

      {/* runner */}
      <path d="M124 132 V148 M222 132 V148" stroke="#B9851C" strokeWidth={4} />
      <path
        d="M98 146 C88 146 88 155 99 155 L262 155 C284 155 293 141 287 129 C283 121 272 125 276 133"
        stroke={url(ids.gold)}
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
