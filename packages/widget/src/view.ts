import type { DiagnosticSnapshot } from './diagnostics';
import { createAttachment } from './screenshot';
import { createReview } from './review';
import widgetMark from '../../design/widget-mark.svg?raw';
import palette from '../../design/palette.css?inline';
import styles from './widget.css?inline';
import { messages, resolveLanguage } from './i18n';
import { accentText, type WidgetSettings } from './settings';

interface ViewOptions {
  buttonLabel?: string;
  reporterEmail?: string;
  preview?: boolean;
  signal?: AbortSignal;
  getSnapshot?: () => DiagnosticSnapshot;
}

// Rendering and local interactions are shared. Only the installed widget can submit reports.
export function createWidgetView(host: HTMLElement, settings: WidgetSettings, options: ViewOptions) {
  host.toggleAttribute('data-preview', Boolean(options.preview));
  const language = resolveLanguage(settings.language, navigator.language);
  const text = messages[language];
  host.lang = language;
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = palette + styles;

  const wrapper = document.createElement('div');
  wrapper.className = 'pp-wrapper theme-preview';
  wrapper.innerHTML = `
    <div class="pp-recording" role="group" aria-label="${text.recording}">
      <button class="pp-stop" type="button">${text.stopRecording}</button>
      <time>0:30</time>
      <button class="pp-cancel" type="button" title="${text.discardRecording}" aria-label="${text.discardRecording}">&times;</button>
    </div>
    <div class="pp-panel" role="dialog" aria-labelledby="pp-dialog-title">
      <div class="pp-header">
        <h3 class="pp-title" id="pp-dialog-title"></h3>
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
            <input id="pp-email" name="reporterEmail" type="email" placeholder="${text.emailHint}" maxlength="255" />
          </div>
          <div class="pp-attachment">
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden />
            <button type="button" class="pp-preview" hidden aria-label="${text.previewImage}" aria-expanded="false">
              <img alt="${text.previewImage}" />
            </button>
            <video hidden muted playsinline controls preload="metadata" aria-label="${text.previewRecording}"></video>
            <div class="pp-image-actions">
              <button type="button" class="pp-capture">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3m-4 0h8M9 10h6m-3-3v6"/></svg>
                ${text.capture}
              </button>
              <button type="button" class="pp-record" title="${text.recordHint}" hidden>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="13" height="14" rx="3"/><path d="m15 10 7-4v12l-7-4z"/></svg>
                <span>${text.recordScreen}</span>
              </button>
              <button type="button" class="pp-upload" title="${text.attach}">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m5 20 9-9 7 7"/></svg>
                <span>${text.attach}</span>
              </button>
              <button type="button" class="pp-remove" aria-label="${text.removeImage}" title="${text.removeImage}" hidden>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>
              </button>
            </div>
            <div role="status"></div>
          </div>
          <div class="pp-review">
            <div class="pp-review-row">
              <label><input id="pp-include" type="checkbox" checked />${text.include}</label>
              <button type="button" aria-expanded="false" aria-controls="pp-details">${text.review}</button>
            </div>
            <div id="pp-details" hidden></div>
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
        ${widgetMark}
      </span>
      <span class="pp-launcher-label"></span>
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
    throw new Error('Failed to initialize widget DOM.');
  }

  const title = wrapper.querySelector('.pp-title')!;
  const launcherLabel = wrapper.querySelector('.pp-launcher-label')!;
  const applyAppearance = (appearance: WidgetSettings) => {
    host.dataset.position = appearance.position;
    wrapper.dataset.theme = appearance.theme;
    wrapper.style.setProperty('--pp-accent', appearance.accentColor);
    wrapper.style.setProperty('--pp-on-accent', accentText(appearance.accentColor));
    const label = options.buttonLabel?.trim() || appearance.buttonLabel.trim() || text.launcher;
    title.textContent = label;
    launcherLabel.textContent = label;
    launcherLabel.toggleAttribute('hidden', appearance.iconOnly);
    launcher.toggleAttribute('data-icon-only', appearance.iconOnly);
    launcher.setAttribute('aria-label', label);
  };
  applyAppearance(settings);

  const attachment = createAttachment(form, wrapper, text, submitBtn, options.signal);
  const review = createReview(form, text, language, options.getSnapshot);
  emailInput.defaultValue = options.reporterEmail ?? '';
  const setOpen = (open: boolean, focus = true) => {
    if (open) toast.textContent = '';
    else attachment.onClose();
    review.refresh(open);
    panel.classList.toggle('open', open);
    launcher.setAttribute('aria-expanded', String(open));
    if (!focus) return;
    if (open) {
      titleInput.focus();
    } else {
      launcher.focus();
    }
  };

  launcher.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      setOpen(false);
    }
  });
  closeBtn.addEventListener('click', () => setOpen(false));

  if (options.preview) {
    form.addEventListener('submit', (event) => event.preventDefault());
    submitBtn.type = 'button';
    submitBtn.setAttribute('aria-disabled', 'true');
    setOpen(true, false);
  }

  return { panel, form, attachment, review, feedback, toast, titleInput, descriptionInput, emailInput, submitBtn, text, setOpen, applyAppearance };
}
