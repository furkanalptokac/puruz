import palette from '../../design/palette.css?inline';
import { messages, reportError, resolveLanguage } from './i18n';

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

const WIDGET_STYLES = `
:host {
  all: initial;
  position: fixed;
  color-scheme: light;
  right: max(16px, env(safe-area-inset-right));
  bottom: max(16px, env(safe-area-inset-bottom));
  z-index: 2147483647;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: var(--text);
}

* {
  box-sizing: border-box;
}

.pp-launcher {
  display: inline-flex;
  max-width: calc(100vw - 32px);
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 999px;
  border: none;
  background: var(--graphite);
  color: var(--paper);
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: var(--shadow-card);
  transition: transform 0.15s ease, background 0.15s ease;
}

.pp-launcher-label {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.pp-launcher:hover {
  background: var(--pine);
  transform: translateY(-1px);
}

.pp-brand-icon {
  width: 18px;
  height: 18px;
  display: inline-flex;
  flex-shrink: 0;
}

.pp-panel {
  width: 360px;
  max-height: calc(100dvh - 88px - env(safe-area-inset-bottom));
  max-width: calc(100vw - 32px);
  background: var(--paper);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow-modal);
  margin-bottom: 12px;
  overflow: auto;
  overscroll-behavior: contain;
  display: none;
}

.pp-panel.open {
  display: block;
}

.pp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
}

.pp-title {
  overflow-wrap: anywhere;
  margin: 0;
  font-size: 18px;
  letter-spacing: -.03em;
  font-weight: 700;
  color: var(--text);
}

.pp-close {
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
}

.pp-close:hover {
  background: var(--border);
  color: var(--text);
}

.pp-body {
  padding: 16px 20px 20px;
}

.pp-form {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.pp-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pp-field label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
}

.pp-field input,
.pp-field textarea,
.pp-field select {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border-hover);
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  color: var(--text);
  background: var(--paper);
}

.pp-field textarea {
  min-height: 76px;
  resize: vertical;
}

.pp-field input:focus,
.pp-field textarea:focus,
.pp-field select:focus {
  outline: 2px solid var(--accent-ring);
  border-color: var(--pine);
}

.pp-submit {
  border: none;
  border-radius: 8px;
  padding: 10px 14px;
  background: var(--accent);
  color: var(--paper);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.pp-submit:hover:not(:disabled) {
  background: var(--graphite);
}

.pp-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.pp-feedback {
  font-size: 12px;
  padding: 8px 10px;
  border-radius: 8px;
  display: none;
}

.pp-feedback.error {
  display: block;
  background: var(--danger-bg);
  color: var(--danger);
  border: 1px solid var(--danger-border);
}

.pp-toast:not(:empty) {
  max-width: calc(100vw - 32px);
  margin-bottom: 8px;
  padding: 10px 14px;
  border-radius: 8px;
  box-shadow: var(--shadow-card);
  font-size: 13px;
  background: var(--success-bg);
  color: var(--success);
  border: 1px solid var(--success-border);
}

.pp-footer {
  margin-top: 10px;
  font-size: 11px;
  color: var(--text-muted);
  text-align: right;
}
`;

let activeWidget: AbortController | undefined;

async function loadLanguage(apiUrl: string, projectKey: string, signal: AbortSignal) {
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
    if (!response.ok) return 'en';
    const settings = await response.json();
    return resolveLanguage(settings?.language, navigator.language);
  } catch {
    // Keep reporting available with older APIs or an unavailable settings endpoint.
    return 'en';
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
  const language = await loadLanguage(apiUrl, projectKey, signal);
  if (signal.aborted) return;

  const text = messages[language];
  const host = document.createElement('div');
  host.id = HOST_ELEMENT_ID;
  host.lang = language;
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = palette + WIDGET_STYLES;

  const wrapper = document.createElement('div');
  const label = escapeHtml(config.buttonLabel?.trim() || text.launcher);
  wrapper.style.cssText = 'display:grid;justify-items:end';
  wrapper.innerHTML = `
    <div class="pp-panel" role="dialog" aria-labelledby="pp-dialog-title">
      <div class="pp-header">
        <h3 class="pp-title" id="pp-dialog-title">${label}</h3>
        <button type="button" class="pp-close" aria-label="${text.close}">&times;</button>
      </div>
      <div class="pp-body">
        <form class="pp-form" novalidate>
          <div class="pp-field">
            <label for="pp-title">${text.title} *</label>
            <input id="pp-title" name="title" type="text" placeholder="${text.titleHint}" maxlength="200" required />
          </div>
          <div class="pp-field">
            <label for="pp-description">${text.description} *</label>
            <textarea id="pp-description" name="description" placeholder="${text.descriptionHint}" maxlength="5000" required></textarea>
          </div>
          <div class="pp-field">
            <label for="pp-severity">${text.severity}</label>
            <select id="pp-severity" name="severity">
              <option value="LOW">${text.LOW}</option>
              <option value="MEDIUM" selected>${text.MEDIUM}</option>
              <option value="HIGH">${text.HIGH}</option>
              <option value="CRITICAL">${text.CRITICAL}</option>
            </select>
          </div>
          <div class="pp-field">
            <label for="pp-email">${text.email}</label>
            <input id="pp-email" name="reporterEmail" type="email" placeholder="${text.emailHint}" maxlength="255" value="${escapeHtml(config.reporterEmail || '')}" />
          </div>
          <div class="pp-feedback" id="pp-feedback" role="alert"></div>
          <button type="submit" class="pp-submit">${text.send}</button>
        </form>
        <div class="pp-footer">${text.poweredBy}</div>
      </div>
    </div>
    <div class="pp-toast" role="status" aria-atomic="true"></div>
    <button type="button" class="pp-launcher" aria-expanded="false">
      <span class="pp-brand-icon" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" width="18" height="18"><path d="M9 39h14l8-17 9 23 6-12h9" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><g fill="currentColor"><circle cx="23" cy="14" r="3.3"/><circle cx="39" cy="14" r="3.3"/></g></svg>
      </span>
      <span class="pp-launcher-label">${label}</span>
    </button>
  `;

  shadow.appendChild(style);
  shadow.appendChild(wrapper);

  const panel = shadow.querySelector<HTMLDivElement>('.pp-panel');
  const launcher = shadow.querySelector<HTMLButtonElement>('.pp-launcher');
  const closeBtn = shadow.querySelector<HTMLButtonElement>('.pp-close');
  const form = shadow.querySelector<HTMLFormElement>('.pp-form');
  const feedback = shadow.querySelector<HTMLDivElement>('.pp-feedback');
  const toast = shadow.querySelector<HTMLDivElement>('.pp-toast');
  const titleInput = shadow.querySelector<HTMLInputElement>('#pp-title');
  const descriptionInput = shadow.querySelector<HTMLTextAreaElement>('#pp-description');
  const emailInput = shadow.querySelector<HTMLInputElement>('#pp-email');
  const submitBtn = shadow.querySelector<HTMLButtonElement>('.pp-submit');

  if (!panel || !launcher || !closeBtn || !form || !feedback || !toast ||
      !titleInput || !descriptionInput || !emailInput || !submitBtn) {
    console.warn('[Pürüz] Failed to initialize widget DOM.');
    return;
  }

  const setOpen = (open: boolean) => {
    panel.classList.toggle('open', open);
    launcher.setAttribute('aria-expanded', String(open));
    if (open) {
      titleInput.focus();
    } else {
      launcher.focus();
    }
  };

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

  launcher.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      setOpen(false);
    }
  });
  closeBtn.addEventListener('click', () => setOpen(false));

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

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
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
