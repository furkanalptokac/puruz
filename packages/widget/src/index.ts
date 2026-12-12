import { startCapture } from './capture';
import type { ReportDiagnostics } from './diagnostics';
import { reportError } from './i18n';
import { parseSettings } from './settings';
import { createWidgetView } from './view';

export type ReportSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface PuruzWidgetConfig {
  projectKey: string;
  apiUrl: string;
  buttonLabel?: string;
  reporterEmail?: string;
}

export interface PuruzWidgetProps extends PuruzWidgetConfig {
  /** Set to false to temporarily unmount the widget. Defaults to true. */
  enabled?: boolean;
}

interface IngestPayload {
  title: string;
  description: string;
  severity: ReportSeverity;
  pageUrl?: string;
  userAgent?: string;
  includeDiagnostics: boolean;
  diagnostics?: ReportDiagnostics;
  reporterEmail?: string;
}

interface IngestResponse {
  id: string;
  status: string;
  createdAt: string;
}

const HOST_ELEMENT_ID = 'puruz-widget-host';

let activeWidget: AbortController | undefined;

async function loadSettings(apiUrl: string, projectKey: string, signal: AbortSignal) {
  const request = new AbortController();
  const cancel = () => request.abort();
  signal.addEventListener('abort', cancel, { once: true });
  const timeout = window.setTimeout(cancel, 2000);
  try {
    const response = await fetch(`${apiUrl}/api/v1/widget-settings`, {
      headers: { 'X-Puruz-Key': projectKey },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: request.signal,
    });
    return parseSettings(response.ok ? await response.json() : null);
  } catch {
    // Keep reporting available with older APIs or an unavailable settings endpoint.
    return parseSettings(null);
  } finally {
    window.clearTimeout(timeout);
    signal.removeEventListener('abort', cancel);
  }
}

export function destroy(): void {
  if (typeof document === 'undefined') return;
  try {
    activeWidget?.abort();
    activeWidget = undefined;
    const existing = document.getElementById(HOST_ELEMENT_ID);
    if (existing) {
      existing.remove();
    }
  } catch (err) {
    console.warn('[Pürüz] Failed to destroy widget:', err);
  }
}

export function init(config: PuruzWidgetConfig): void {
  mountWidget(config);
}

/** Bind one widget to a framework component. Stale cleanup must not remove a newer mount. */
export function mountWidget(config: PuruzWidgetProps): () => void {
  const noop = () => {};
  if (typeof document === 'undefined' || !config || config.enabled === false) return noop;

  const projectKey = typeof config.projectKey === 'string' && config.projectKey.trim();
  const apiUrl = typeof config.apiUrl === 'string' && config.apiUrl.trim().replace(/\/+$/, '');
  if (!projectKey || !apiUrl) {
    console.warn('[Pürüz] Missing required projectKey or apiUrl.');
    return noop;
  }

  destroy();
  const controller = new AbortController();
  activeWidget = controller;
  const cleanup = () => {
    if (activeWidget === controller) destroy();
  };
  void initialize({ ...config, projectKey, apiUrl }, controller.signal).catch((error) => {
    if (controller.signal.aborted) return;
    cleanup();
    console.warn('[Pürüz] Initialization failed:', error);
  });
  return cleanup;
}

async function initialize(config: PuruzWidgetConfig, signal: AbortSignal) {
  const { projectKey, apiUrl } = config;
  const settings = await loadSettings(apiUrl, projectKey, signal);
  if (signal.aborted) return;

  const sendReport = window.fetch.bind(window);
  const host = document.createElement('div');
  host.id = HOST_ELEMENT_ID;
  const {
    panel, form, attachment, review, feedback, toast, titleInput, descriptionInput, emailInput, submitBtn, text, setOpen,
  } = createWidgetView(host, settings, {
    signal, buttonLabel: config.buttonLabel, reporterEmail: config.reporterEmail, getSnapshot: () => capture.snapshot(),
  });
  const capture = startCapture(settings, apiUrl, signal);

  let toastTimeout: number | undefined;
  signal.addEventListener('abort', () => window.clearTimeout(toastTimeout), { once: true });

  const showFeedback = (message = '', field?: HTMLInputElement | HTMLTextAreaElement) => {
    const previous = form.querySelector('[aria-invalid]');
    previous?.removeAttribute('aria-invalid');
    previous?.removeAttribute('aria-describedby');
    feedback.classList.toggle('error', Boolean(message));
    feedback.textContent = message;
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', feedback.id);
      field.focus();
    }
  };

  form.addEventListener('input', (event) => {
    if (event.target instanceof HTMLElement && event.target.hasAttribute('aria-invalid')) showFeedback();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitBtn.disabled) return;
    showFeedback();

    try {
      const formData = new FormData(form);
      const title = String(formData.get('title') ?? '').trim();
      const description = String(formData.get('description') ?? '').trim();
      const severity = String(formData.get('severity') ?? 'MEDIUM') as ReportSeverity;
      const reporterEmailRaw = String(formData.get('reporterEmail') ?? '').trim();

      if (title.length < 3 || title.length > 200) {
        showFeedback(text.invalidTitle, titleInput);
        return;
      }
      if (description.length < 5 || description.length > 5000) {
        showFeedback(text.invalidDescription, descriptionInput);
        return;
      }

      if (emailInput.validity.typeMismatch || reporterEmailRaw.length > 255) {
        showFeedback(text.invalidEmail, emailInput);
        return;
      }

      const payload: IngestPayload = {
        title,
        description,
        severity,
        ...review.payload(),
        ...(reporterEmailRaw ? { reporterEmail: reporterEmailRaw } : {}),
      };

      const body = attachment.body(payload);
      attachment.lock(true);
      submitBtn.disabled = true;
      submitBtn.textContent = text.sending;

      const response = await sendReport(`${apiUrl}/api/v1/ingest`, {
        method: 'POST',
        signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        headers: {
          ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : {}),
          'X-Puruz-Key': projectKey,
        },
        body,
      });

      if (!response.ok) {
        const part = typeof body === 'string' ? undefined : body.has('recording') ? 'recording' : 'screenshot';
        showFeedback(await reportError(response, text, part));
        return;
      }

      const created = (await response.json()) as IngestResponse;
      if (signal.aborted) return;
      capture.clear();
      form.reset();
      if (panel.classList.contains('open')) setOpen(false);
      toast.textContent = text.received(created.id.slice(0, 8));
      window.clearTimeout(toastTimeout);
      toastTimeout = window.setTimeout(() => { toast.textContent = ''; }, 5000);
    } catch {
      if (signal.aborted) return;
      showFeedback(text.network);
    } finally {
      attachment.lock(false);
      submitBtn.disabled = false;
      submitBtn.textContent = text.send;
    }
  });

  const mount = () => {
    if (!signal.aborted && document.body) {
      document.body.appendChild(host);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true, signal });
  } else {
    mount();
  }
}

function autoInitFromScriptTag(): void {
  try {
    const script =
      (document.currentScript as HTMLScriptElement | null) ??
      document.querySelector<HTMLScriptElement>('script[data-project-key]');
    if (!script) return;

    const projectKey = script.dataset.projectKey;
    const apiUrl = script.dataset.apiUrl;
    const buttonLabel = script.dataset.buttonLabel;
    const reporterEmail = script.dataset.reporterEmail;

    if (projectKey && apiUrl) {
      init({ projectKey, apiUrl, buttonLabel, reporterEmail });
    }
  } catch (err) {
    console.warn('[Pürüz] Auto-init failed:', err);
  }
}

if (typeof document !== 'undefined') autoInitFromScriptTag();
