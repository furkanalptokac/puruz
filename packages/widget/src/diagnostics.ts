export interface Device {
  browser?: string;
  browserVersion?: string;
  os?: string;
  screenWidth?: number;
  screenHeight?: number;
  viewportWidth?: number;
  viewportHeight?: number;
  language?: string;
}

export interface ConsoleErrorEntry {
  kind: 'CONSOLE' | 'EXCEPTION' | 'REJECTION';
  message: string;
  timestamp: number;
}

export interface NetworkErrorEntry {
  method: string;
  path: string;
  status?: number;
  failure?: 'NETWORK' | 'TIMEOUT' | 'ABORT';
  durationMs: number;
  timestamp: number;
}

export interface ReportDiagnostics {
  device?: Device;
  consoleErrors?: ConsoleErrorEntry[];
  networkErrors?: NetworkErrorEntry[];
}

export interface DiagnosticSnapshot {
  pageUrl?: string;
  userAgent?: string;
  device: Device;
  consoleErrors: ConsoleErrorEntry[];
  networkErrors: NetworkErrorEntry[];
}

const browsers: [string, RegExp][] = [
  ['Edge', /(?:Edg(?:e|A|iOS)?)\/([\d.]+)/],
  ['Opera', /(?:OPR|OPiOS)\/([\d.]+)/],
  ['Samsung Internet', /SamsungBrowser\/([\d.]+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
  ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
  ['Safari', /Version\/([\d.]+).*Safari/],
];
const systems: [string, RegExp][] = [
  ['iOS', /iPhone|iPad|iPod/], ['Android', /Android/], ['Windows', /Windows/],
  ['ChromeOS', /CrOS/], ['macOS', /Macintosh|Mac OS X/], ['Linux', /Linux/],
];

export function detectDevice(agent: string): Device {
  const device: Device = { os: systems.find(([, pattern]) => pattern.test(agent))?.[0] };
  for (const [name, pattern] of browsers) {
    const version = pattern.exec(agent)?.[1];
    if (version && /^\d{1,6}(\.\d{1,8}){0,4}$/.test(version)) {
      device.browser = name;
      device.browserVersion = version;
      break;
    }
  }
  return device;
}

// Keep these filters aligned with DiagnosticPrivacy on the API.
const sensitive = /pass(?:word|wd|phrase)|secret|token|api[-_ ]?key|authorization|bearer|basic\s|cookie|session|credential|jwt|private[-_ ]?key|pk_|sk_|@/i;
const privateRoute = /^(?:reset(?:-password)?|verify|confirm|invite|auth|activate|magic-link|users?|accounts?|profiles?)$/i;
const opaque = /[a-f0-9]{16,}|[a-z0-9_-]{24,}|\d{6,}/i;

export function cleanPath(path: string, max = 256) {
  let hideNext = false;
  const pathname = path.split(/[?#]/, 1)[0];
  // Bound work even for very long URLs. Never include part of an unreviewed segment.
  const bounded = pathname.length > max ? pathname.slice(0, pathname.lastIndexOf('/', max - 1) + 1) + '_' : pathname;
  return bounded.split('/').map((part) => {
    if (!part) return '';
    const hide = hideNext || sensitive.test(part) || !/^[a-z0-9._~-]+$/i.test(part) || opaque.test(part);
    hideNext = sensitive.test(part) || privateRoute.test(part);
    return hide ? '_' : part;
  }).join('/').slice(0, max);
}

export function cleanPageUrl(value?: string | null) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (/^https?:$/.test(url.protocol)) return (url.origin + cleanPath(url.pathname, 2048)).slice(0, 2048);
  } catch {
    // Invalid and non-HTTP addresses are omitted, including in old reports.
  }
}

export function cleanMessage(value: unknown) {
  const raw = value instanceof Error ? value.message : value;
  if (typeof raw !== 'string' || raw.length > 2048 || sensitive.test(raw) || /[{}=]/.test(raw)) return '[redacted]';
  const line = raw.split(/[\r\n]/, 1)[0].replace(/[\x00-\x1f\x7f-\x9f]/g, ' ').trim()
    .replace(/(?:[a-z][a-z0-9+.-]*:\/\/|[/?#])\S*/gi, '[url]')
    .replace(new RegExp(opaque, 'gi'), '[redacted]');
  return line.slice(0, 240).replace(/[\ud800-\udfff]$/u, '') || '[redacted]';
}

function dimension(value: number) {
  return Number.isInteger(value) && value > 0 && value <= 100000 ? value : undefined;
}

export function environment() {
  const agent = (navigator.userAgent ?? '').slice(0, 512);
  const userAgent = sensitive.test(agent) || agent.includes('://')
    ? undefined : agent.replace(/[\x00-\x1f\x7f-\x9f]/g, ' ').split(/[?#]/, 1)[0];
  const language = navigator.language;
  return {
    pageUrl: cleanPageUrl(window.location.href),
    userAgent,
    device: {
      ...detectDevice(agent),
      screenWidth: dimension(window.screen?.width),
      screenHeight: dimension(window.screen?.height),
      viewportWidth: dimension(window.innerWidth),
      viewportHeight: dimension(window.innerHeight),
      language: language?.length <= 35 && /^[a-z]{2,8}(-[a-z0-9]{1,8})*$/i.test(language) ? language : undefined,
    },
  };
}

export function selectedDiagnostics(
  snapshot: DiagnosticSnapshot | undefined,
  include: boolean,
  shareConsole = false,
  shareNetwork = false,
) {
  if (!snapshot || !include) return { includeDiagnostics: false };
  const { pageUrl, userAgent, device, consoleErrors, networkErrors } = snapshot;
  return {
    includeDiagnostics: true, pageUrl, userAgent,
    diagnostics: {
      device,
      ...(shareConsole && consoleErrors.length ? { consoleErrors } : {}),
      ...(shareNetwork && networkErrors.length ? { networkErrors } : {}),
    },
  };
}
