export const dateFormats = ['auto', 'DD.MM.YYYY', 'MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'] as const;
export const timeFormats = ['auto', '12h', '24h'] as const;

export type DateFormat = typeof dateFormats[number];
export type TimeFormat = typeof timeFormats[number];

export function createDateTimeFormats(browserLanguage: string, dateFormat: DateFormat, timeFormat: TimeFormat) {
  const browserDate = new Intl.DateTimeFormat(browserLanguage, { day: '2-digit', month: '2-digit', year: 'numeric' });
  const clockLocales = { auto: browserLanguage, '12h': 'en-US', '24h': 'en-GB' };
  const clocks = {
    auto: new Intl.DateTimeFormat(clockLocales.auto, { timeStyle: 'short' }),
    '12h': new Intl.DateTimeFormat(clockLocales['12h'], { timeStyle: 'short' }),
    '24h': new Intl.DateTimeFormat(clockLocales['24h'], { timeStyle: 'short' }),
  };
  const eventClock = new Intl.DateTimeFormat(clockLocales[timeFormat], { timeStyle: 'medium' });

  function formatDate(date: Date, pattern = dateFormat, compact = false) {
    if (pattern === 'auto') {
      if (!compact) return browserDate.format(date);
      // Some locales change separators when Intl is asked to omit the year (e.g. tr-TR).
      const parts = browserDate.formatToParts(date);
      const day = parts.findIndex((part) => part.type === 'day');
      const month = parts.findIndex((part) => part.type === 'month');
      return parts.slice(Math.min(day, month), Math.max(day, month) + 1).map((part) => part.value).join('');
    }
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).padStart(4, '0');
    switch (pattern) {
      case 'DD.MM.YYYY': return compact ? day + '.' + month : day + '.' + month + '.' + year;
      case 'MM/DD/YYYY': return compact ? month + '/' + day : month + '/' + day + '/' + year;
      case 'DD/MM/YYYY': return compact ? day + '/' + month : day + '/' + month + '/' + year;
      case 'YYYY-MM-DD': return year + '-' + month + '-' + day;
    }
  }

  function formatInboxDate(date: Date) {
    return formatDate(date, dateFormat, date.getFullYear() === new Date().getFullYear());
  }

  function formatTime(date: Date, pattern = timeFormat) {
    return clocks[pattern].format(date);
  }

  function formatDateTime(date: Date) {
    return formatDate(date) + ' · ' + formatTime(date);
  }

  function formatEventTime(timestamp: number) {
    return formatDate(new Date(timestamp)) + ' · ' + eventClock.format(timestamp);
  }

  return { formatDate, formatInboxDate, formatTime, formatDateTime, formatEventTime };
}
