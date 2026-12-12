import { useSyncExternalStore } from 'react';
import { en } from './en';
import { tr } from './tr';

const storageKey = 'puruz_language';
export type Locale = 'en' | 'tr';
export type LanguagePreference = Locale | 'auto';
export type Messages = typeof en;
export type MessageKey = {
  [K in keyof Messages]: Messages[K] extends string ? K : never
}[keyof Messages];

function createCatalog(locale: Locale) {
  const messages = locale === 'tr' ? tr : en;
  const number = new Intl.NumberFormat(locale);
  const plural = new Intl.PluralRules(locale);
  return {
    locale,
    messages,
    number,
    shortDate: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }),
    longDate: new Intl.DateTimeFormat(locale, { dateStyle: 'long' }),
    dateTime: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' }),
    reportCount(count: number) {
      const noun = plural.select(count) === 'one' ? messages.oneReport : messages.manyReports;
      return `${number.format(count)} ${noun}`;
    },
  };
}

const catalogs = { en: createCatalog('en'), tr: createCatalog('tr') };

function readPreference(): LanguagePreference {
  const value = localStorage.getItem(storageKey);
  return value === 'en' || value === 'tr' ? value : 'auto';
}

function resolveLanguage(preference: LanguagePreference) {
  const browserLocale: Locale = /^tr(?:-|$)/i.test(navigator.language) ? 'tr' : 'en';
  return { preference, ...catalogs[preference === 'auto' ? browserLocale : preference] };
}

// Cache the snapshot so React can subscribe without rebuilding Intl formatters.
let current = resolveLanguage(readPreference());
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function syncLanguage() {
  const next = resolveLanguage(readPreference());
  if (next.preference === current.preference && next.locale === current.locale) return;
  current = next;
  listeners.forEach((listener) => listener());
}

window.addEventListener('languagechange', syncLanguage);
window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) syncLanguage();
});

export function setLanguage(value: LanguagePreference) {
  if (value === 'auto') localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, value);
  syncLanguage();
}

function getI18n() {
  return current;
}

export function useI18n() {
  return useSyncExternalStore(subscribe, getI18n);
}
