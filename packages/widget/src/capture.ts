import { cleanMessage, cleanPath, environment } from './diagnostics.js';
import type { ConsoleErrorEntry, DiagnosticSnapshot, NetworkErrorEntry } from './diagnostics.js';
import type { WidgetSettings } from './settings';

const historyMs = 5 * 60 * 1000;
const maxEntries = 10;

function recent<T extends { timestamp: number }>() {
  let entries: T[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const prune = () => {
    const cutoff = Date.now() - historyMs;
    entries = entries.filter((entry) => entry.timestamp > cutoff);
  };
  const schedule = () => {
    clearTimeout(timer);
    if (entries.length) {
      timer = setTimeout(() => { prune(); schedule(); }, Math.max(1, entries[0].timestamp + historyMs - Date.now()));
    }
  };
  return {
    add(entry: T) {
      prune();
      entries.push(entry);
      if (entries.length > maxEntries) entries.shift();
      schedule();
    },
    read() { prune(); return entries.slice(); },
    clear() { clearTimeout(timer); entries = []; },
  };
}

// Host globals may be frozen or already instrumented. Leave later wrappers intact.
function replace<T extends object, K extends keyof T>(target: T, key: K, wrapper: T[K], signal: AbortSignal) {
  const original = target[key];
  try {
    target[key] = wrapper;
    signal.addEventListener('abort', () => {
      if (target[key] === wrapper) {
        try { target[key] = original; } catch { /* The host froze this property. */ }
      }
    }, { once: true });
    return true;
  } catch {
    return false;
  }
}

function captureConsole(signal: AbortSignal, add: (entry: ConsoleErrorEntry) => void) {
  function record(kind: ConsoleErrorEntry['kind'], value: unknown) {
    if (signal.aborted) return;
    try {
      add({ kind, message: cleanMessage(value), timestamp: Date.now() });
    } catch { /* Ignore unusual host objects, e.g. revoked proxies. */ }
  }
  const original = console.error;
  replace(console, 'error', function (this: Console, ...args: unknown[]) {
    record('CONSOLE', args[0]);
    return original.apply(this, args);
  }, signal);
  window.addEventListener('error', (event) => {
    if (event.message) record('EXCEPTION', event.message);
  }, { signal });
  window.addEventListener('unhandledrejection', (event) => record('REJECTION', event.reason), { signal });
}

function captureNetwork(apiUrl: string, signal: AbortSignal, add: (entry: NetworkErrorEntry) => void) {
  const excluded = new Set(['widget-settings', 'ingest'].map((route) => {
    const url = new URL(apiUrl + '/api/v1/' + route, document.baseURI);
    return url.origin + url.pathname;
  }));

  function describe(input: RequestInfo | URL, method?: string) {
    if (signal.aborted) return;
    const request = typeof Request !== 'undefined' && input instanceof Request ? input : undefined;
    if (!request && typeof input !== 'string' && !(input instanceof URL)) return;
    const url = new URL(request?.url ?? String(input), document.baseURI);
    if (!/^https?:$/.test(url.protocol) || excluded.has(url.origin + url.pathname)) return;
    const verb = (method ?? request?.method ?? 'GET').toUpperCase();
    return {
      method: /^(GET|HEAD|POST|PUT|DELETE|PATCH|OPTIONS)$/.test(verb) ? verb : 'OTHER',
      path: cleanPath(url.pathname),
    };
  }

  type RequestSummary = ReturnType<typeof describe>;
  function finish(info: RequestSummary, start: number, status: number, failure?: NetworkErrorEntry['failure']) {
    if (!info || signal.aborted || (!failure && (status < 400 || status > 599))) return;
    const timestamp = Date.now();
    const durationMs = Math.min(86400000, Math.max(0, timestamp - start));
    add({ ...info, timestamp, durationMs, ...(failure ? { failure } : { status }) });
  }

  const original = window.fetch;
  if (original) {
    replace(window, 'fetch', function (this: Window, ...args: Parameters<typeof fetch>) {
      const start = Date.now();
      let info: RequestSummary;
      try { info = describe(args[0], args[1]?.method); } catch { return original.apply(this, args); }
      if (!info) return original.apply(this, args);
      let pending: Promise<Response>;
      try {
        pending = original.apply(this, args);
      } catch (error) {
        finish(info, start, 0, 'NETWORK');
        throw error;
      }
      return pending.then((response) => {
        finish(info, start, response.status);
        return response;
      }, (error: unknown) => {
        const name = error instanceof Error ? error.name : '';
        finish(info, start, 0, name === 'AbortError' ? 'ABORT' : name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK');
        throw error;
      });
    }, signal);
  }

  if (!window.XMLHttpRequest) return;
  const prototype = window.XMLHttpRequest.prototype;
  const { open, send } = prototype;
  const requests = new WeakMap<XMLHttpRequest, RequestSummary>();
  const listeners = new WeakMap<XMLHttpRequest, () => void>();

  const installed = replace(prototype, 'open', function (this: XMLHttpRequest, method: string, url: string | URL) {
    const result = Reflect.apply(open, this, arguments);
    if (!signal.aborted) {
      listeners.get(this)?.();
      requests.delete(this);
      try { requests.set(this, describe(url, method)); } catch { /* Skip unsupported URL objects. */ }
    }
    return result;
  } as typeof open, signal);
  if (!installed) return;

  replace(prototype, 'send', function (this: XMLHttpRequest, ...args: Parameters<typeof send>) {
    const info = requests.get(this);
    if (!info || signal.aborted || listeners.has(this)) return send.apply(this, args);
    const start = Date.now();
    const events = ['load', 'error', 'abort', 'timeout'];
    const cleanup = () => {
      for (const event of events) this.removeEventListener(event, done);
      signal.removeEventListener('abort', cleanup);
      listeners.delete(this);
    };
    const done = (event: Event) => {
      cleanup();
      const failure = event.type === 'abort' ? 'ABORT' : event.type === 'timeout' ? 'TIMEOUT'
        : event.type === 'error' ? 'NETWORK' : undefined;
      finish(info, start, this.status, failure);
    };
    listeners.set(this, cleanup);
    signal.addEventListener('abort', cleanup, { once: true });
    for (const event of events) this.addEventListener(event, done);
    try {
      return send.apply(this, args);
    } catch (error) {
      if (listeners.has(this)) finish(info, start, 0, 'NETWORK');
      cleanup();
      throw error;
    }
  }, signal);
}

export function startCapture(settings: WidgetSettings, apiUrl: string, signal: AbortSignal) {
  const consoleErrors = recent<ConsoleErrorEntry>();
  const networkErrors = recent<NetworkErrorEntry>();
  const clear = () => { consoleErrors.clear(); networkErrors.clear(); };
  if (!signal.aborted) {
    signal.addEventListener('abort', clear, { once: true });
    if (settings.captureConsoleErrors) captureConsole(signal, consoleErrors.add);
    if (settings.captureNetworkErrors) captureNetwork(apiUrl, signal, networkErrors.add);
  }
  return {
    clear,
    snapshot(): DiagnosticSnapshot {
      return { ...environment(), consoleErrors: consoleErrors.read(), networkErrors: networkErrors.read() };
    },
  };
}
