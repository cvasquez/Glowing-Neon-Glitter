/**
 * Each SVG part is a string of inner markup positioned on a 200×200 grid.
 * The composition function wraps them in a single <svg> with the right
 * viewBox and z-order.
 *
 * Body parts use {{COLOR}} as a placeholder — substituted at compose time.
 * All other parts are static.
 */

export interface Part {
  id: string;
  /** Inner SVG markup. */
  svg: string;
  /** Human label for the picker UI. */
  label: string;
}

/* ------------------------------- BODIES ------------------------------- */

export const BODIES: Part[] = [
  {
    id: 'round',
    label: 'Round',
    svg: `
      <ellipse cx="100" cy="135" rx="55" ry="48" fill="{{COLOR}}" />
      <ellipse cx="82" cy="125" rx="14" ry="9" fill="rgba(255,255,255,0.35)" />
    `,
  },
  {
    id: 'tall',
    label: 'Tall',
    svg: `
      <rect x="55" y="90" width="90" height="100" rx="42" fill="{{COLOR}}" />
      <rect x="68" y="100" width="22" height="14" rx="7" fill="rgba(255,255,255,0.35)" />
    `,
  },
  {
    id: 'blob',
    label: 'Blob',
    svg: `
      <path d="M50 150 Q40 110 80 100 Q100 80 130 100 Q170 110 160 155 Q150 195 100 190 Q60 190 50 150 Z"
            fill="{{COLOR}}" />
      <ellipse cx="78" cy="125" rx="12" ry="7" fill="rgba(255,255,255,0.35)" />
    `,
  },
];

/* -------------------------------- HEADS -------------------------------- */

export const HEADS: Part[] = [
  {
    id: 'round',
    label: 'Round',
    svg: `
      <circle cx="100" cy="78" r="44" fill="#FFE2D6" stroke="#1A0A2A" stroke-width="3" />
    `,
  },
  {
    id: 'oval',
    label: 'Oval',
    svg: `
      <ellipse cx="100" cy="78" rx="42" ry="50" fill="#FFE2D6" stroke="#1A0A2A" stroke-width="3" />
    `,
  },
  {
    id: 'mushroom',
    label: 'Mushroom',
    svg: `
      <path d="M55 88 Q55 30 100 30 Q145 30 145 88 Z"
            fill="#FF7A3D" stroke="#1A0A2A" stroke-width="3" />
      <circle cx="80" cy="55" r="6" fill="#FFE2D6" />
      <circle cx="115" cy="48" r="5" fill="#FFE2D6" />
      <ellipse cx="100" cy="100" rx="32" ry="22" fill="#FFE2D6" stroke="#1A0A2A" stroke-width="3" />
    `,
  },
];

/* -------------------------------- EYES -------------------------------- */

export const EYES: Part[] = [
  {
    id: 'dot',
    label: 'Dot',
    svg: `
      <circle cx="84" cy="82" r="4" fill="#1A0A2A" />
      <circle cx="116" cy="82" r="4" fill="#1A0A2A" />
    `,
  },
  {
    id: 'sparkle',
    label: 'Sparkle',
    svg: `
      <g fill="#1A0A2A">
        <circle cx="84" cy="82" r="6" />
        <circle cx="116" cy="82" r="6" />
      </g>
      <g fill="#FFFFFF">
        <circle cx="86" cy="80" r="2" />
        <circle cx="118" cy="80" r="2" />
      </g>
    `,
  },
  {
    id: 'wide',
    label: 'Wide',
    svg: `
      <g stroke="#1A0A2A" stroke-width="2.5" fill="#FFFFFF">
        <ellipse cx="84" cy="82" rx="8" ry="9" />
        <ellipse cx="116" cy="82" rx="8" ry="9" />
      </g>
      <circle cx="84" cy="84" r="3.5" fill="#1A0A2A" />
      <circle cx="116" cy="84" r="3.5" fill="#1A0A2A" />
    `,
  },
];

/* -------------------------------- NOSES -------------------------------- */

export const NOSES: Part[] = [
  {
    id: 'none',
    label: 'None',
    svg: ``,
  },
  {
    id: 'dot',
    label: 'Dot',
    svg: `<circle cx="100" cy="95" r="2.5" fill="#1A0A2A" />`,
  },
  {
    id: 'button',
    label: 'Button',
    svg: `
      <ellipse cx="100" cy="95" rx="5" ry="3.5" fill="#FF8DC3" stroke="#1A0A2A" stroke-width="1.5" />
    `,
  },
];

/* ------------------------------- MOUTHS ------------------------------- */

export const MOUTHS: Part[] = [
  {
    id: 'smile',
    label: 'Smile',
    svg: `
      <path d="M86 108 Q100 120 114 108"
            stroke="#1A0A2A" stroke-width="3" stroke-linecap="round" fill="none" />
    `,
  },
  {
    id: 'open',
    label: 'Open',
    svg: `
      <path d="M88 105 Q100 122 112 105 Q108 116 100 117 Q92 116 88 105 Z"
            fill="#FF2EB6" stroke="#1A0A2A" stroke-width="2.5" />
    `,
  },
  {
    id: 'smirk',
    label: 'Smirk',
    svg: `
      <path d="M88 110 Q104 116 116 105"
            stroke="#1A0A2A" stroke-width="3" stroke-linecap="round" fill="none" />
    `,
  },
];

export const PARTS = {
  bodies: BODIES,
  heads: HEADS,
  eyes: EYES,
  noses: NOSES,
  mouths: MOUTHS,
} as const;

export type PartCategory = keyof typeof PARTS;

/** Look up a single part by category and id, or fall back to the first one. */
export function getPart(category: PartCategory, id: string): Part {
  const list = PARTS[category];
  return list.find((p) => p.id === id) ?? list[0]!;
}
