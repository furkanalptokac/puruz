export type ReportSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface PuruzWidgetConfig {
  projectKey: string;
  apiUrl: string;
  buttonLabel?: string;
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
  right: 20px;
  bottom: 20px;
  z-index: 2147483647;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #0f172a;
}

* {
  box-sizing: border-box;
}

.pp-launcher {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 999px;
  border: none;
  background: #4f46e5;
  color: #ffffff;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 10px 25px rgba(79, 70, 229, 0.35);
  transition: transform 0.15s ease, background 0.15s ease;
}

.pp-launcher:hover {
  background: #4338ca;
  transform: translateY(-1px);
}

.pp-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #a5b4fc;
}

.pp-panel {
  width: 340px;
  max-width: calc(100vw - 32px);
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.18);
  margin-bottom: 12px;
  overflow: hidden;
  display: none;
}

.pp-panel.open {
  display: block;
}

.pp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.pp-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

.pp-close {
  border: none;
  background: transparent;
  color: #64748b;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
}

.pp-close:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.pp-body {
  padding: 14px 16px 16px;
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
  color: #334155;
}

.pp-field input,
.pp-field textarea,
.pp-field select {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  color: #0f172a;
  background: #ffffff;
}

.pp-field textarea {
  min-height: 76px;
  resize: vertical;
}

.pp-field input:focus,
.pp-field textarea:focus,
.pp-field select:focus {
  outline: 2px solid rgba(79, 70, 229, 0.25);
  border-color: #4f46e5;
}

.pp-submit {
  border: none;
  border-radius: 8px;
  padding: 10px 14px;
  background: #4f46e5;
  color: #ffffff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.pp-submit:hover:not(:disabled) {
  background: #4338ca;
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
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.pp-feedback.success {
  display: block;
  background: #f0fdf4;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.pp-footer {
  margin-top: 10px;
  font-size: 11px;
  color: #94a3b8;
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
    style.textContent = WIDGET_STYLES;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div class="pp-panel" role="dialog" aria-label="Report a bug">
        <div class="pp-header">
          <h3 class="pp-title">Report a bug</h3>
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
              <input id="pp-email" name="reporterEmail" type="email" placeholder="you@example.com" maxlength="255" />
            </div>
            <div class="pp-feedback" role="status"></div>
            <button type="submit" class="pp-submit">Send report</button>
          </form>
          <div class="pp-footer">Powered by Pürüz</div>
        </div>
      </div>
      <button type="button" class="pp-launcher" aria-expanded="false">
        <span class="pp-dot" aria-hidden="true"></span>
        <span>${escapeHtml(config.buttonLabel || 'Report a bug')}</span>
      </button>
    `;

    shadow.appendChild(style);
    shadow.appendChild(wrapper);

    const panel = shadow.querySelector<HTMLDivElement>('.pp-panel');
    const launcher = shadow.querySelector<HTMLButtonElement>('.pp-launcher');
    const closeBtn = shadow.querySelector<HTMLButtonElement>('.pp-close');
    const form = shadow.querySelector<HTMLFormElement>('.pp-form');
    const feedback = shadow.querySelector<HTMLDivElement>('.pp-feedback');
    const submitBtn = shadow.querySelector<HTMLButtonElement>('.pp-submit');

    if (!panel || !launcher || !closeBtn || !form || !feedback || !submitBtn) {
      console.warn('[Pürüz] Failed to initialize widget DOM.');
      return;
    }

    const setOpen = (open: boolean) => {
      panel.classList.toggle('open', open);
      launcher.setAttribute('aria-expanded', String(open));
      if (open) {
        const titleInput = shadow.querySelector<HTMLInputElement>('#pp-title');
        titleInput?.focus();
      }
    };

    const showFeedback = (kind: 'error' | 'success' | null, message = '') => {
      feedback.className = kind ? `pp-feedback ${kind}` : 'pp-feedback';
      feedback.textContent = message;
    };

    launcher.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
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
        showFeedback('success', `Thanks! Report received (${created.id.slice(0, 8)}).`);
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

    if (projectKey && apiUrl) {
      init({ projectKey, apiUrl, buttonLabel });
    }
  } catch (err) {
    console.warn('[Pürüz] Auto-init failed:', err);
  }
}

autoInitFromScriptTag();
