import { de } from './de';
import { en } from './en';
import { hu } from './hu';

const dictionaries = { de, en, hu };

export type Locale = keyof typeof dictionaries;

export function resolveLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const base = language.toLowerCase().split('-')[0];
    if (base === 'hu' || base === 'de' || base === 'en') {
      return base;
    }
  }

  return 'en';
}

export function getMessages(locale: Locale) {
  return dictionaries[locale];
}
