import assert from 'node:assert/strict';
import test from 'node:test';
import { createDateTimeFormats } from './dist/i18n/dateTime.js';

const year = new Date().getFullYear();
const sample = new Date(year, 11, 1, 21, 39, 7);

test('browser defaults use the region for the clock, date order and separator', () => {
  for (const [language, compact, time] of [
    ['tr-TR', '01.12', '21:39'],
    ['en-GB', '01/12', '21:39'],
    ['en-US', '12/01', '9:39 PM'],
  ]) {
    const formats = createDateTimeFormats(language, 'auto', 'auto');
    assert.equal(formats.formatInboxDate(sample), compact);
    assert.equal(formats.formatTime(sample).replace(/\s/g, ' '), time);
  }
});

test('an explicit date format is independent from the clock', () => {
  for (const [pattern, compact, full] of [
    ['DD.MM.YYYY', '01.12', '01.12.' + year],
    ['MM/DD/YYYY', '12/01', '12/01/' + year],
    ['DD/MM/YYYY', '01/12', '01/12/' + year],
    ['YYYY-MM-DD', year + '-12-01', year + '-12-01'],
  ]) {
    const formats = createDateTimeFormats('en-US', pattern, '24h');
    assert.equal(formats.formatInboxDate(sample), compact);
    assert.equal(formats.formatDate(sample), full);
    assert.equal(formats.formatDateTime(sample), full + ' · 21:39');
    assert.equal(formats.formatEventTime(sample.getTime()), full + ' · 21:39:07');
  }
});

test('the inbox keeps the year for reports outside the current year', () => {
  const past = new Date(year - 1, 11, 31, 23, 59);
  for (const format of ['auto', 'DD.MM.YYYY', 'MM/DD/YYYY']) {
    const formats = createDateTimeFormats('tr-TR', format, 'auto');
    assert.equal(formats.formatInboxDate(past), formats.formatDate(past));
    assert.ok(formats.formatInboxDate(past).includes(String(year - 1)));
  }
});

test('12-hour time uses AM and PM at midnight and noon, even on Turkish browsers', () => {
  const formats = createDateTimeFormats('tr-TR', 'auto', '12h');
  for (const [hour, expected] of [[0, '12:05 AM'], [12, '12:05 PM'], [21, '9:05 PM']]) {
    const value = new Date(2026, 11, 1, hour, 5);
    assert.equal(formats.formatTime(value).replace(/\s/g, ' '), expected);
    assert.equal(formats.formatTime(value, '24h'), String(hour).padStart(2, '0') + ':05');
    assert.equal(formats.formatDate(value), '01.12.2026');
  }
});
