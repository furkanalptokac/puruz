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

interface IngestPayload {
  title: string;
  description: string;
  severity: ReportSeverity;
  pageUrl: string;
  userAgent: string;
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
  void initialize(config).catch((error) => console.warn('[Pürüz] Initialization failed:', error));
}

async function initialize(config: PuruzWidgetConfig) {
  const projectKey = config.projectKey?.trim();
  const apiUrl = config.apiUrl?.trim().replace(/\/+$/, '');

  if (!projectKey || !apiUrl) {
    console.warn('[Pürüz] Missing required projectKey or apiUrl.');
    return;
  }

  destroy();
  activeWidget = new AbortController();
  const { signal } = activeWidget;
  const settings = await loadSettings(apiUrl, projectKey, signal);
  if (signal.aborted) return;

  const host = document.createElement('div');
  host.id = HOST_ELEMENT_ID;
  const {
    panel, form, feedback, toast, titleInput, descriptionInput, emailInput, submitBtn, text, setOpen,
  } = createWidgetView(host, settings, { buttonLabel: config.buttonLabel, reporterEmail: config.reporterEmail });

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
        pageUrl: window.location.href,
        userAgent: navigator.userAgent,
        ...(reporterEmailRaw ? { reporterEmail: reporterEmailRaw } : {}),
      };

      submitBtn.disabled = true;
      submitBtn.textContent = text.sending;

      const response = await fetch(`${apiUrl}/api/v1/ingest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Puruz-Key': projectKey,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        showFeedback(await reportError(response, text));
        return;
      }

      const created = (await response.json()) as IngestResponse;
      if (signal.aborted) return;
      form.reset();
      if (panel.classList.contains('open')) setOpen(false);
      toast.textContent = text.received(created.id.slice(0, 8));
      window.clearTimeout(toastTimeout);
      toastTimeout = window.setTimeout(() => { toast.textContent = ''; }, 5000);
    } catch (err) {
      console.warn('[Pürüz] Failed to submit bug report:', err);
      showFeedback(text.network);
    } finally {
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

autoInitFromScriptTag();
