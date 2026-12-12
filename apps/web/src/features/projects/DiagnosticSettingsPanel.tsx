import { useState, type FormEvent } from 'react';
import { FileText, Globe, ShieldCheck, Terminal } from 'lucide-react';
import { messages as widgetMessages } from '../../../../../packages/widget/src/i18n';
import { updateWidgetSettings } from '../../api/projects';
import { Button } from '../../components/Button';
import { SettingsFooter, settingsForm } from '../../components/Settings';
import { useToast } from '../../components/Toast';
import { useI18n } from '../../i18n';
import { requestError, useRequestError } from '../../i18n/useRequestError';
import type { ProjectResponse, WidgetSettings } from '../../types/api';
import { TechnicalDetails } from '../reports/ReportTechnicalDetails';

interface DiagnosticSettingsProps {
  projectId: string;
  saved: WidgetSettings;
  saving: boolean;
  setSaving: (saving: boolean) => void;
  onProjectUpdated: (project: ProjectResponse) => void;
}

function flags(settings: WidgetSettings) {
  return {
    captureConsoleErrors: settings.captureConsoleErrors === true,
    captureNetworkErrors: settings.captureNetworkErrors === true,
  };
}

export function DiagnosticSettingsPanel({ projectId, saved, saving, setSaving, onProjectUpdated }: DiagnosticSettingsProps) {
  const { messages, locale } = useI18n();
  const labels = widgetMessages[locale];
  const notify = useToast();
  const { error, setError } = useRequestError();
  const [draft, setDraft] = useState(() => flags(saved));
  const [timestamp] = useState(Date.now);
  const options = [
    { key: 'captureConsoleErrors', title: labels.consoleErrors, hint: messages.captureConsoleHint, Icon: Terminal },
    { key: 'captureNetworkErrors', title: labels.networkErrors, hint: messages.captureNetworkHint, Icon: Globe },
  ] as const;
  const changed = options.some(({ key }) => draft[key] !== saved[key]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changed || saving) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateWidgetSettings(projectId, { ...saved, ...draft });
      if (options.some(({ key }) => updated.widgetSettings?.[key] !== draft[key])) {
        setError('widgetUpgrade');
        return;
      }
      onProjectUpdated(updated);
      notify('diagnosticSaved');
    } catch (err) {
      setError(requestError(err, 'diagnosticFailed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={settingsForm} onSubmit={save}>
      <div className="grid min-h-0 grid-cols-[46%_minmax(0,1fr)] overflow-y-auto overscroll-contain max-[781px]:grid-cols-1">
        <div className="min-w-0 p-6 max-[881px]:px-4 max-[541px]:py-4">
          <h3 className="m-0 text-[16px] tracking-tight">{messages.diagnosticLogs}</h3>
          <p className="mt-2 mb-5 text-[13px] leading-relaxed text-muted">{messages.diagnosticHint}</p>
          <fieldset disabled={saving} className="m-0 grid min-w-0 gap-3 p-0">
            {options.map(({ key, title, hint, Icon }) => (
              <label key={key} className="group grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border border-line p-4 hover:border-(--border-hover) has-checked:border-link has-checked:bg-(--selection) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-link">
                <span className="flex items-center gap-2 text-[14px] font-semibold">
                  <Icon size={16} className="shrink-0 text-muted group-has-checked:text-link" aria-hidden="true" />{title}
                </span>
                <input type="checkbox" role="switch" className="sr-only" name={key}
                  checked={draft[key]} aria-label={title} aria-describedby={key + '-hint'}
                  onChange={() => { setError(null); setDraft({ ...draft, [key]: !draft[key] }); }} />
                <span aria-hidden="true" className="flex h-5 w-9 items-center rounded-full bg-muted p-0.5 group-has-checked:bg-link forced-colors:outline">
                  <span className="size-4 rounded-full bg-white shadow-sm motion-safe:transition-transform group-has-checked:translate-x-4 forced-colors:outline" />
                </span>
                <span id={key + '-hint'} className="col-span-full text-[13px] leading-relaxed text-muted">{hint}</span>
              </label>
            ))}
          </fieldset>
          <div className="mt-5 grid gap-2 border-t border-line pt-5 text-[12px] leading-relaxed text-muted">
            <strong className="flex items-center gap-2 text-[13px] font-semibold text-content">
              <ShieldCheck size={16} aria-hidden="true" className="shrink-0 text-(--success)" />{messages.privacyTitle}
            </strong>
            <span>{messages.privacyHint}</span>
            <span>{messages.privacyExcluded}</span>
          </div>
        </div>
        <section className="min-w-0 border-l border-line bg-canvas p-6 max-[881px]:px-4 max-[781px]:border-t max-[781px]:border-l-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
            <h3 className="m-0 flex items-center gap-2 text-[13px] font-semibold text-content">
              <FileText size={16} aria-hidden="true" />{messages.sampleReport}
            </h3>
            {messages.sampleHint}
          </div>
          <TechnicalDetails diagnostics={{
            device: { browser: 'Chrome', browserVersion: '136.0', os: 'macOS', screenWidth: 1920, screenHeight: 1080,
              viewportWidth: 1440, viewportHeight: 900, language: locale === 'tr' ? 'tr-TR' : 'en-US' },
            consoleErrors: draft.captureConsoleErrors ? [
              { kind: 'EXCEPTION', message: 'TypeError: cart.items is undefined', timestamp },
            ] : [],
            networkErrors: draft.captureNetworkErrors ? [
              { method: 'POST', path: '/api/checkout', status: 503, durationMs: 308, timestamp: timestamp - 520 },
            ] : [],
          }} />
          {!draft.captureConsoleErrors && !draft.captureNetworkErrors && (
            <p className="mt-3 rounded-xl border border-dashed border-line p-4 text-center text-[13px] leading-relaxed text-muted">
              {messages.sampleNoLogs}
            </p>
          )}
        </section>
      </div>
      <SettingsFooter error={error}>
        {changed && !saving && (
          <Button variant="ghost" onClick={() => { setDraft(flags(saved)); setError(null); }}>{messages.restoreSaved}</Button>
        )}
        <Button type="submit" disabled={saving || !changed}>{saving ? messages.saving : messages.saveChanges}</Button>
      </SettingsFooter>
    </form>
  );
}
