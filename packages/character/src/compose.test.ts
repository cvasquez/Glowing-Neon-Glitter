import { describe, expect, it } from 'vitest';
import { composeCharacter } from './compose.js';

const fixture = {
  name: 'Spark',
  bodyId: 'round',
  bodyColor: '#FF2EB6',
  headId: 'round',
  eyesId: 'sparkle',
  noseId: 'dot',
  mouthId: 'smile',
  accessoryIds: [],
};

describe('composeCharacter', () => {
  it('produces an svg with correct viewBox', () => {
    const svg = composeCharacter(fixture);
    expect(svg).toContain('<svg');
    expect(svg).toContain('viewBox="0 0 200 200"');
    expect(svg).toContain('aria-label="Spark"');
  });

  it('substitutes body color', () => {
    const svg = composeCharacter(fixture);
    expect(svg).toContain('#FF2EB6');
  });

  it('is deterministic', () => {
    expect(composeCharacter(fixture)).toBe(composeCharacter(fixture));
  });

  it('escapes the name attribute', () => {
    const svg = composeCharacter({ ...fixture, name: 'Mr "Sparkles" <3' });
    expect(svg).toContain('aria-label="Mr &quot;Sparkles&quot; &lt;3"');
  });

  it('falls back when given an unknown part', () => {
    const svg = composeCharacter({ ...fixture, eyesId: 'nope' });
    expect(svg).toContain('<svg');
  });

  it('honors opts.size', () => {
    expect(composeCharacter(fixture, { size: 64 })).toContain('width="64"');
  });

  it('omits the wrapper when inner=true', () => {
    const inner = composeCharacter(fixture, { inner: true });
    expect(inner).not.toContain('<svg');
  });

  it('rejects unsafe halo colors', () => {
    const svg = composeCharacter(fixture, { haloColor: 'javascript:alert(1)' });
    expect(svg).not.toContain('javascript');
  });
});
