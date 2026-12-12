import palette from '../../design/palette.css?inline';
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

export function destroy(): void {
  try {
    const existing = document.getElementById(HOST_ELEMENT_ID);
    if (existing) {
      existing.remove();
    }
  } catch (err) {
    console.warn('[Pürüz] Failed to destroy widget:', err);
  }
}

export function init(config: PuruzWidgetConfig): void {
  try {
    const projectKey = config.projectKey?.trim();
    const apiUrl = config.apiUrl?.trim().replace(/\/+$/, '');

    if (!projectKey || !apiUrl) {
      console.warn('[Pürüz] Missing required projectKey or apiUrl.');
      return;
    }

    destroy();

    const host = document.createElement('div');
    host.id = HOST_ELEMENT_ID;
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = palette + WIDGET_STYLES;

    const wrapper = document.createElement('div');
    const label = escapeHtml(config.buttonLabel?.trim() || 'Report a bug');
    wrapper.style.cssText = 'display:grid;justify-items:end';
    wrapper.innerHTML = `
      <div class="pp-panel" role="dialog" aria-labelledby="pp-dialog-title">
        <div class="pp-header">
          <h3 class="pp-title" id="pp-dialog-title">${label}</h3>
          <button type="button" class="pp-close" aria-label="Close">&times;</button>
        </div>
        <div class="pp-body">
          <form class="pp-form" novalidate>
            <div class="pp-field">
              <label for="pp-title">Title *</label>
              <input id="pp-title" name="title" type="text" placeholder="Short summary of the issue" maxlength="200" required />
            </div>
            <div class="pp-field">
              <label for="pp-description">What happened? *</label>
              <textarea id="pp-description" name="description" placeholder="Steps to reproduce or what looked wrong..." maxlength="5000" required></textarea>
            </div>
            <div class="pp-field">
              <label for="pp-severity">Severity</label>
              <select id="pp-severity" name="severity">
                <option value="LOW">Low</option>
                <option value="MEDIUM" selected>Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div class="pp-field">
              <label for="pp-email">Your email (optional)</label>
              <input id="pp-email" name="reporterEmail" type="email" placeholder="you@example.com" maxlength="255" value="${escapeHtml(config.reporterEmail || '')}" />
            </div>
            <div class="pp-feedback" role="status"></div>
            <button type="submit" class="pp-submit">Send report</button>
          </form>
          <div class="pp-footer">Powered by Pürüz</div>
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
    let toastTimeout: number | undefined;
    const submitBtn = shadow.querySelector<HTMLButtonElement>('.pp-submit');

    if (!panel || !launcher || !closeBtn || !form || !feedback || !toast || !submitBtn) {
      console.warn('[Pürüz] Failed to initialize widget DOM.');
      return;
    }

    const setOpen = (open: boolean) => {
      panel.classList.toggle('open', open);
      launcher.setAttribute('aria-expanded', String(open));
      if (open) {
        const titleInput = shadow.querySelector<HTMLInputElement>('#pp-title');
        titleInput?.focus();
      } else {
        launcher.focus();
      }
    };

    const showFeedback = (kind: 'error' | null, message = '') => {
      feedback.className = kind ? `pp-feedback ${kind}` : 'pp-feedback';
      feedback.textContent = message;
    };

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
      showFeedback(null);

      try {
        const formData = new FormData(form);
        const title = String(formData.get('title') ?? '').trim();
        const description = String(formData.get('description') ?? '').trim();
        const severity = String(formData.get('severity') ?? 'MEDIUM') as ReportSeverity;
        const reporterEmailRaw = String(formData.get('reporterEmail') ?? '').trim();

        if (title.length < 3) {
          showFeedback('error', 'Please enter a title (at least 3 characters).');
          return;
        }
        if (description.length < 5) {
          showFeedback('error', 'Please describe the issue (at least 5 characters).');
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
        submitBtn.textContent = 'Sending...';

        const response = await fetch(`${apiUrl}/api/v1/ingest`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Puruz-Key': projectKey,
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          let detail = `Could not submit report (HTTP ${response.status}).`;
          try {
            const problem = (await response.json()) as {
              detail?: string;
              fieldErrors?: Record<string, string>;
            };
            const firstField = problem.fieldErrors
              ? Object.values(problem.fieldErrors)[0]
              : undefined;
            detail = firstField || problem.detail || detail;
          } catch {
            // Keep fallback detail
          }
          showFeedback('error', detail);
          return;
        }

        const created = (await response.json()) as IngestResponse;
        form.reset();
        if (panel.classList.contains('open')) setOpen(false);
        toast.textContent = `Report received (${created.id.slice(0, 8)}).`;
        window.clearTimeout(toastTimeout);
        toastTimeout = window.setTimeout(() => { toast.textContent = ''; }, 5000);
      } catch (err) {
        console.warn('[Pürüz] Failed to submit bug report:', err);
        showFeedback('error', 'Network error while sending report. Please try again.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send report';
      }
    });

    const mount = () => {
      if (document.body) {
        document.body.appendChild(host);
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount, { once: true });
    } else {
      mount();
    }
  } catch (err) {
    console.warn('[Pürüz] Initialization failed:', err);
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
