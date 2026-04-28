import type { CharacterInput } from '@gng/shared';
import { getPart } from './parts.js';

export interface ComposeOptions {
  /**
   * If set, draws a circular halo behind the character in this color.
   * Useful for the widget's collapsed badge.
   */
  haloColor?: string;
  /** Size of the produced SVG in CSS pixels. Defaults to 200. */
  size?: number;
  /** If true, omits the outer <svg> wrapper and returns only the inner group. */
  inner?: boolean;
}

const SAFE_HEX = /^#[0-9a-fA-F]{6}$/;

/**
 * Compose a character SVG from its part references.
 *
 * The output is deterministic — same input → byte-identical SVG, which makes
 * it cacheable by character version.
 */
export function composeCharacter(character: CharacterInput, opts: ComposeOptions = {}): string {
  const size = opts.size ?? 200;
  const color = SAFE_HEX.test(character.bodyColor) ? character.bodyColor : '#FF2EB6';

  const body = getPart('bodies', character.bodyId).svg.replaceAll('{{COLOR}}', color);
  const head = getPart('heads', character.headId).svg;
  const eyes = getPart('eyes', character.eyesId).svg;
  const nose = getPart('noses', character.noseId).svg;
  const mouth = getPart('mouths', character.mouthId).svg;

  const halo = opts.haloColor && SAFE_HEX.test(opts.haloColor)
    ? `<circle cx="100" cy="110" r="92" fill="${opts.haloColor}" opacity="0.18" />`
    : '';

  const inner = `${halo}${body}${head}${eyes}${nose}${mouth}`;

  if (opts.inner) return inner;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="${escapeAttr(character.name)}">${inner}</svg>`;
}

function escapeAttr(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Pick a uniformly random character from the parts library. */
export function randomCharacter(name: string, palette: readonly string[]): CharacterInput {
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]!;
  return {
    name,
    bodyId: pick(['round', 'tall', 'blob']),
    bodyColor: pick(palette),
    headId: pick(['round', 'oval', 'mushroom']),
    eyesId: pick(['dot', 'sparkle', 'wide']),
    noseId: pick(['none', 'dot', 'button']),
    mouthId: pick(['smile', 'open', 'smirk']),
    accessoryIds: [],
  };
}
