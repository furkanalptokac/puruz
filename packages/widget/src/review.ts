import { environment, selectedDiagnostics } from './diagnostics';
import type { DiagnosticSnapshot } from './diagnostics';
import type { messages } from './i18n';

export function createReview(form: HTMLFormElement, text: typeof messages.en, language: string, getSnapshot?: () => DiagnosticSnapshot) {
  const container = form.querySelector<HTMLElement>('.pp-review')!;
  const include = container.querySelector<HTMLInputElement>('#pp-include')!;
  const toggle = container.querySelector<HTMLButtonElement>('button')!;
  const details = container.querySelector<HTMLElement>('#pp-details')!;
  const hint = document.createElement('div');
  hint.className = 'pp-logs-hint';
  hint.hidden = true;
  details.before(hint);
  const clock = new Intl.DateTimeFormat(language, { dateStyle: 'short', timeStyle: 'medium' });
  let snapshot: DiagnosticSnapshot | undefined;
  let consoleChoice: HTMLInputElement | undefined;
  let networkChoice: HTMLInputElement | undefined;

  function updateHint() {
    const selected = [
      consoleChoice?.checked && text.consoleErrors,
      networkChoice?.checked && text.networkErrors,
    ].filter(Boolean);
    hint.hidden = !details.hidden || !include.checked || !(snapshot?.consoleErrors.length || snapshot?.networkErrors.length);
    hint.textContent = selected.length ? text.selectedLogs(selected.join(' · ')) : text.availableLogs;
  }

  function expand(open: boolean) {
    details.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? text.hide : text.review;
    updateHint();
  }
  toggle.addEventListener('click', () => {
    expand(details.hidden);
    if (!details.hidden) {
      const panel = form.closest('.pp-panel');
      if (panel && details.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom) {
        panel.scrollTop += container.getBoundingClientRect().top - panel.getBoundingClientRect().top - 12;
      }
    }
  });
  include.addEventListener('change', () => {
    for (const choice of [consoleChoice, networkChoice]) {
      if (!choice) continue;
      choice.disabled = !include.checked;
      if (!include.checked) choice.checked = false;
    }
    updateHint();
  });

  function rows(label: string, items: { meta: string; description: string }[]) {
    if (!items.length) return;
    const group = document.createElement('div');
    const heading = document.createElement('label');
    const choice = document.createElement('input');
    choice.type = 'checkbox';
    choice.disabled = !include.checked;
    heading.append(choice, label + ' (' + items.length + ')');
    group.append(heading);
    for (const item of items) {
      const row = document.createElement('code');
      const meta = document.createElement('small');
      meta.textContent = item.meta;
      row.textContent = item.description;
      group.append(meta, row);
    }
    details.append(group);
    return choice;
  }

  // Take one snapshot per opening. Never append new events after review.
  function refresh(open: boolean) {
    details.replaceChildren();
    consoleChoice = networkChoice = undefined;
    snapshot = open ? getSnapshot?.() ?? { ...environment(), consoleErrors: [], networkErrors: [] } : undefined;
    expand(false);
    if (!snapshot) return;
    const { device, pageUrl, userAgent, consoleErrors, networkErrors } = snapshot;
    const list = document.createElement('dl');
    function line(label: string, value?: string) {
      if (!value) return;
      const key = document.createElement('dt');
      const detail = document.createElement('dd');
      key.textContent = label;
      detail.textContent = value;
      list.append(key, detail);
    }
    line(text.page, pageUrl);
    line(text.browser, [device.browser, device.browserVersion, device.os].filter(Boolean).join(' '));
    line(text.language, device.language);
    if (device.screenWidth && device.screenHeight) line(text.screen, device.screenWidth + ' × ' + device.screenHeight);
    if (device.viewportWidth && device.viewportHeight) line(text.viewport, device.viewportWidth + ' × ' + device.viewportHeight);
    details.append(list);
    if (userAgent) {
      const raw = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = text.agent;
      raw.append(summary, userAgent);
      details.append(raw);
    }
    if (consoleErrors.length || networkErrors.length) {
      const note = document.createElement('p');
      note.textContent = text.optionalLogs;
      details.append(note);
      consoleChoice = rows(text.consoleErrors, consoleErrors.map((entry) => ({
        meta: clock.format(entry.timestamp) + ' · ' + text[entry.kind],
        description: entry.message,
      })));
      networkChoice = rows(text.networkErrors, networkErrors.map((entry) => ({
        meta: clock.format(entry.timestamp) + ' · ' + entry.durationMs + ' ms',
        description: entry.method + ' ' + entry.path + ' · ' + (entry.failure ? text[entry.failure] : entry.status),
      })));
    }
  }

  function payload() {
    return selectedDiagnostics(snapshot, include.checked, consoleChoice?.checked, networkChoice?.checked);
  }

  return { refresh, payload };
}
