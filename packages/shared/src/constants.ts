export const RESOURCE_TYPES = ['berries', 'gold', 'wood'] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const RESOURCE_EMOJI: Record<ResourceType, string> = {
  berries: '🍓',
  gold: '💰',
  wood: '🪵',
};

export const RESOURCE_LABEL: Record<ResourceType, string> = {
  berries: 'Berries',
  gold: 'Gold',
  wood: 'Wood',
};

/** Visitor earns this many of the host site's resource per pop-by. */
export const VISITOR_EARN = 5;

/** Host earns this many of their own resource per unique daily visitor. */
export const HOST_EARN = 2;

/** Max length of a pop-by note. */
export const NOTE_MAX = 140;

/** Max length of a character name. */
export const CHARACTER_NAME_MAX = 24;

/** Max length of a user handle. */
export const HANDLE_MAX = 24;

export const NEON_PALETTE = [
  '#FF2EB6',
  '#3DF0FF',
  '#B14DFF',
  '#A1FF3D',
  '#FFD93D',
  '#FF7A3D',
  '#FFB1E6',
  '#9CE0FF',
] as const;

export const DEFAULT_EMOJI_SET = ['👋', '✨', '💖', '🌸', '🌟', '🍓', '🪩', '🥹'] as const;

/** Brand tokens, also exposed as CSS variables in the widget shadow root. */
export const BRAND = {
  pink: '#FF2EB6',
  cyan: '#3DF0FF',
  purple: '#B14DFF',
  lime: '#A1FF3D',
  yellow: '#FFD93D',
  bg: '#14091F',
  bgElev: '#1F0F30',
} as const;
