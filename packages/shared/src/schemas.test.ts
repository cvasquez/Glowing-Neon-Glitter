import { describe, expect, it } from 'vitest';
import { handleSchema, popbySchema, characterSchema, domainSchema } from './schemas.js';

describe('handleSchema', () => {
  it('accepts good handles', () => {
    expect(handleSchema.parse('chris')).toBe('chris');
    expect(handleSchema.parse('a-b_c-1')).toBe('a-b_c-1');
  });
  it('rejects bad handles', () => {
    expect(() => handleSchema.parse('A')).toThrow();
    expect(() => handleSchema.parse('-leading')).toThrow();
    expect(() => handleSchema.parse('trailing-')).toThrow();
    expect(() => handleSchema.parse('')).toThrow();
    expect(() => handleSchema.parse('has space')).toThrow();
  });
});

describe('popbySchema', () => {
  it('caps note at 140 chars', () => {
    expect(() =>
      popbySchema.parse({ siteKey: 'aaaaaaaa', emoji: '👋', note: 'a'.repeat(141) }),
    ).toThrow();
    expect(
      popbySchema.parse({ siteKey: 'aaaaaaaa', emoji: '👋', note: 'a'.repeat(140) }).note,
    ).toHaveLength(140);
  });
  it('defaults note to empty string', () => {
    expect(popbySchema.parse({ siteKey: 'aaaaaaaa', emoji: '👋' }).note).toBe('');
  });
});

describe('characterSchema', () => {
  it('requires hex color', () => {
    expect(() =>
      characterSchema.parse({
        name: 'Spark',
        bodyId: 'round',
        bodyColor: 'pink',
        headId: 'round',
        eyesId: 'dot',
        noseId: 'none',
        mouthId: 'smile',
      }),
    ).toThrow();
    expect(
      characterSchema.parse({
        name: 'Spark',
        bodyId: 'round',
        bodyColor: '#FF2EB6',
        headId: 'round',
        eyesId: 'dot',
        noseId: 'none',
        mouthId: 'smile',
      }).bodyColor,
    ).toBe('#FF2EB6');
  });
});

describe('domainSchema', () => {
  it('lowercases and accepts a normal domain', () => {
    expect(domainSchema.parse('Example.COM')).toBe('example.com');
  });
  it('rejects schemes and paths', () => {
    expect(() => domainSchema.parse('https://example.com')).toThrow();
    expect(() => domainSchema.parse('example.com/path')).toThrow();
  });
});
