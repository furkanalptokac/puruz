import { useSyncExternalStore } from 'react';
import { createDateTimeFormats, dateFormats, timeFormats, type DateFormat, type TimeFormat } from './dateTime';
import { en } from './en';
import { tr } from './tr';

const languageKey = 'puruz_language';
const dateKey = 'puruz_date_format';
const timeKey = 'puruz_time_format';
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
    reportCount(count: number) {
      const noun = plural.select(count) === 'one' ? messages.oneReport : messages.manyReports;
      return `${number.format(count)} ${noun}`;
    },
  };
}

const catalogs = { en: createCatalog('en'), tr: createCatalog('tr') };

function readPreference<T extends string>(key: string, choices: readonly T[]) {
  const value = localStorage.getItem(key);
  return choices.find((choice) => choice === value) ?? 'auto';
}

function readPreferences() {
  const browserLanguage = navigator.language || 'en';
  const preference = readPreference(languageKey, ['en', 'tr']);
  const dateFormat = readPreference(dateKey, dateFormats);
  const timeFormat = readPreference(timeKey, timeFormats);
  const browserLocale: Locale = /^tr(?:-|$)/i.test(browserLanguage) ? 'tr' : 'en';
  return {
    browserLanguage, preference, dateFormat, timeFormat,
    ...catalogs[preference === 'auto' ? browserLocale : preference],
    ...createDateTimeFormats(browserLanguage, dateFormat, timeFormat),
  };
}

// Cache the snapshot so React can subscribe without rebuilding Intl formatters.
let current = readPreferences();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function syncPreferences() {
  const next = readPreferences();
  if (next.preference === current.preference && next.browserLanguage === current.browserLanguage &&
      next.dateFormat === current.dateFormat && next.timeFormat === current.timeFormat) return;
  current = next;
  listeners.forEach((listener) => listener());
}

window.addEventListener('languagechange', syncPreferences);
window.addEventListener('storage', (event) => {
  if (event.key === null || [languageKey, dateKey, timeKey].includes(event.key)) syncPreferences();
});

function savePreference(key: string, value: string) {
  if (value === 'auto') localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  syncPreferences();
}

export function setLanguage(value: LanguagePreference) {
  savePreference(languageKey, value);
}

export function setDateFormat(value: DateFormat) {
  savePreference(dateKey, value);
}

export function setTimeFormat(value: TimeFormat) {
  savePreference(timeKey, value);
}

export function resetDateTime() {
  localStorage.removeItem(dateKey);
  localStorage.removeItem(timeKey);
  syncPreferences();
}

function getI18n() {
  return current;
}

export function useI18n() {
  return useSyncExternalStore(subscribe, getI18n);
}
