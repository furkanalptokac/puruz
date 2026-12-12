import type { DiagnosticSnapshot } from './diagnostics';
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

  const review = createReview(form, text, language, options.getSnapshot);
  emailInput.defaultValue = options.reporterEmail ?? '';
  const setOpen = (open: boolean, focus = true) => {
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

  return { panel, form, review, feedback, toast, titleInput, descriptionInput, emailInput, submitBtn, text, setOpen, applyAppearance };
}
