import { en } from './en';
import { tr } from './tr';

export const locale = /^tr(?:-|$)/i.test(navigator.language) ? 'tr' : 'en';
export const messages = locale === 'tr' ? tr : en;

export const shortDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
export const longDate = new Intl.DateTimeFormat(locale, { dateStyle: 'long' });
export const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' });
export const number = new Intl.NumberFormat(locale);
const plural = new Intl.PluralRules(locale);

export function reportCount(count: number) {
  const noun = plural.select(count) === 'one' ? messages.oneReport : messages.manyReports;
  return `${number.format(count)} ${noun}`;
}
