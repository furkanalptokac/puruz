import { stripVTControlCharacters } from 'node:util';

const colors = { api: 36, web: 32, widget: 35, db: 34, puruz: 39 };

// Scope Spring's compact output to the combined runner. Keep application logs and stack traces.
export const compactApiEnv = {
  SPRING_MAIN_BANNERMODE: 'off',
  LOGGING_LEVEL_ROOT: 'WARN',
  LOGGING_LEVEL_COM_PURUZ: 'INFO',
  LOGGING_PATTERN_CONSOLE: '%-5level %logger{0} · %msg%n%wEx',
};

export function formatLine(name, line, { color = false, verbose = false, time = new Date() } = {}) {
  let text = stripVTControlCharacters(line).trimEnd();
  if (!text) return '';
  text = text.replace(/^Using generated security password: .+$/, 'Using generated security password: [redacted]');

  if (!verbose && name === 'api') {
    if (/^\[INFO\](?: |$)/.test(text)) return '';
    if (/^INFO\s+PuruzApiApplication · (Starting PuruzApiApplication |No active profile set,)/.test(text)) return '';
    if (/^\s*(Container|Network|Volume) \S+ (Creating|Created|Starting|Started|Running|Waiting|Healthy)$/.test(text)) return '';
    text = text.replace(/^\[puruz\] /, '');
    if (text.startsWith('Ensuring PostgreSQL') || text.startsWith('Failed to start PostgreSQL')) name = 'db';
  }
  if (!verbose && (name === 'web' || name === 'widget')) {
    if (/^(> (@puruz\/|vite )|\s*VITE v\S+\s+ready in|\s*➜\s+(Local|Network):)/.test(text)) return '';
    text = text.replace(/^(?:\d{1,2}:\d\d:\d\d(?: [AP]M)? )?\[vite\]\s*/, '');
  }

  const paint = (style, value) => color ? `\x1b[${style}m${value}\x1b[0m` : value;
  const clock = paint(2, time.toTimeString().slice(0, 8));
  const label = paint(`1;${colors[name]}`, name.toUpperCase().padEnd(6));
  const message = text.replace(
    /^(\s*)(\[?(?:ERROR|FATAL|WARN(?:ING)?|Failed|Compile failed|Internal server error)\b\]?)/i,
    (_, indent, level) => indent + paint(/warn/i.test(level) ? '1;33' : '1;31', level),
  );
  return `${clock}  ${label} ${paint(2, '│')} ${message}`;
}
