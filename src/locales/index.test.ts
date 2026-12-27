import { describe, expect, it } from 'vitest';

import { resolveLocale } from './index';

describe('resolveLocale', () => {
  it('uses the first supported language, including regional variants', () => {
    expect(resolveLocale(['fr-FR', 'HU-hu', 'de-DE'])).toBe('hu');
    expect(resolveLocale(['de-AT'])).toBe('de');
  });

  it('falls back to English when no language is supported', () => {
    expect(resolveLocale(['fr-FR'])).toBe('en');
    expect(resolveLocale([])).toBe('en');
  });
});
