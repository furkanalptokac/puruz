import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowDownLeft, ArrowDownRight, Check, Moon, RotateCcw, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import widgetMark from '../../../../../packages/design/widget-mark.svg?inline';
import { defaults, accentText } from '../../../../../packages/widget/src/settings';
import { messages as widgetMessages, resolveLanguage } from '../../../../../packages/widget/src/i18n';
import { Button } from '../../components/Button';
import { ChoiceCard, SettingsFooter, settingsForm } from '../../components/Settings';
import { Input, Select } from '../../components/Fields';
import { useI18n } from '../../i18n';
import { useRequestError, requestError } from '../../i18n/useRequestError';
import { useToast } from '../../components/Toast';
import { updateWidgetSettings } from '../../api/projects';
import type { ProjectResponse, WidgetSettings } from '../../types/api';
import { WidgetPreview } from './WidgetPreview';

const colors = [defaults.accentColor, '#355d9e', '#6354ba', '#a43364', '#b14432', '#26705a'];
const labelStyle = 'text-[13px] font-semibold';
const row = 'grid grid-cols-[minmax(0,1fr)_minmax(0,58%)] items-center gap-2 max-[361px]:grid-cols-1';
const hexColor = /^#?[0-9a-f]{6}$/i;

function ButtonStyle({ settings, label, onChange }: {
  settings: WidgetSettings;
  label: string;
  onChange: (iconOnly: boolean) => void;
}) {
  const { messages } = useI18n();
  return (
    <fieldset className="m-0 min-w-0 p-0">
      <legend className={`mb-2.5 p-0 ${labelStyle}`}>{messages.buttonStyle}</legend>
      <div className="grid grid-cols-2 gap-3">
        {[false, true].map((iconOnly) => (
          <ChoiceCard key={String(iconOnly)} name="buttonStyle" value={iconOnly ? 'icon' : 'text'}
            checked={settings.iconOnly === iconOnly} onChange={() => onChange(iconOnly)}
            caption={iconOnly ? messages.iconOnly : messages.iconAndText}>
            <span aria-hidden="true" className={`flex h-8 min-w-0 max-w-[calc(100%-18px)] items-center justify-center gap-1 rounded-full shadow-(--shadow-card) ${iconOnly ? 'w-8' : 'pr-3 pl-2'}`}
              style={{ backgroundColor: settings.accentColor, color: accentText(settings.accentColor) }}>
              <span className="size-4 shrink-0 bg-current mask-contain mask-center mask-no-repeat" style={{ maskImage: `url("${widgetMark}")` }} />
              {!iconOnly && <span className="truncate text-[11px] font-semibold">{label}</span>}
            </span>
          </ChoiceCard>
        ))}
      </div>
    </fieldset>
  );
}

function Choices<T extends string>({ name, label, value, options, onChange }: {
  name: string;
  label: string;
  value: T;
  options: [T, string, LucideIcon][];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={row}>
      <span className={labelStyle}>{label}</span>
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-canvas p-1">
        {options.map(([choice, title, Icon]) => (
          <label key={choice}
            className="relative flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-md text-[12px] font-medium text-muted hover:text-content has-checked:bg-surface has-checked:font-semibold has-checked:text-content has-checked:shadow-(--shadow-card) has-focus-visible:outline-2 has-focus-visible:outline-link forced-colors:has-checked:outline">
            <input type="radio" className="sr-only" name={name} value={choice} checked={value === choice}
              onChange={() => onChange(choice)} />
            <Icon size={14} aria-hidden="true" />
            {title}
          </label>
        ))}
      </div>
    </div>
  );
}

interface WidgetSettingsPanelProps {
  previewing: boolean;
  projectId: string;
  saved: WidgetSettings;
  saving: boolean;
  setSaving: (value: boolean) => void;
  onProjectUpdated: (project: ProjectResponse) => void;
}

export function WidgetSettingsPanel({ previewing, projectId, saved, saving, setSaving, onProjectUpdated }: WidgetSettingsPanelProps) {
  const { messages } = useI18n();
  const [draft, setDraft] = useState(() => ({ ...defaults, ...saved }));
  const [hex, setHex] = useState(saved.accentColor ?? defaults.accentColor);
  const { error, setError } = useRequestError();
  const notify = useToast();
  const validColor = hexColor.test(hex);
  const keys = Object.keys(defaults) as (keyof WidgetSettings)[];
  const changed = keys.some((key) => draft[key] !== (saved[key] ?? defaults[key]));
  const atDefaults = validColor && keys.every((key) => draft[key] === defaults[key]);
  const selectedColor = validColor ? draft.accentColor.toLowerCase() : null;
  const language = resolveLanguage(draft.language, navigator.language);

  function edit(change: Partial<WidgetSettings>) {
    setError(null);
    if (change.accentColor) setHex(change.accentColor);
    setDraft((current) => ({ ...current, ...change }));
  }

  function changeColor(value: string) {
    if (hexColor.test(value)) {
      edit({ accentColor: '#' + value.replace('#', '').toLowerCase() });
    } else {
      setHex(value);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !changed || !validColor) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateWidgetSettings(projectId, {
        ...draft, captureConsoleErrors: undefined, captureNetworkErrors: undefined,
      });
      if (!updated.widgetSettings || (draft.iconOnly && !updated.widgetSettings.iconOnly)) {
        setError('widgetUpgrade');
        return;
      }
      edit({ ...defaults, ...updated.widgetSettings });
      onProjectUpdated(updated);
      notify('widgetSaved');
    } catch (err) {
      setError(requestError(err, 'widgetFailed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-[46%_minmax(0,1fr)] max-[781px]:grid-cols-1">
      <form onSubmit={save} className={`${settingsForm} ${previewing ? 'max-[781px]:hidden' : ''}`}>
        <div className="overflow-y-auto overscroll-contain px-6 py-5 max-[881px]:px-4 [@media(height<760px)]:py-3.5">
          <fieldset disabled={saving} className="m-0 grid min-w-0 gap-5 p-0 [@media(height<760px)]:gap-3.5">
            <ButtonStyle settings={draft} label={draft.buttonLabel.trim() || widgetMessages[language].launcher}
              onChange={(iconOnly) => edit({ iconOnly })} />
            <Input label={draft.iconOnly ? messages.formTitle : messages.sharedTitle} name="buttonLabel" maxLength={80}
              value={draft.buttonLabel} placeholder={widgetMessages[language].launcher}
              onChange={(event) => edit({ buttonLabel: event.target.value })} hint={messages.defaultTitle} />
            <Choices name="position" label={messages.widgetPosition} value={draft.position}
              options={[['bottom-left', messages.bottomLeft, ArrowDownLeft], ['bottom-right', messages.bottomRight, ArrowDownRight]]}
              onChange={(position) => edit({ position })} />

            <fieldset className="m-0 min-w-0 p-0">
              <legend className={`mb-2.5 w-full p-0 ${labelStyle}`}>
                {messages.accentColor}
                {!validColor && <span id="hex-error" className="float-right text-[12px] font-medium text-danger">{messages.invalidColor}</span>}
              </legend>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2 max-[881px]:gap-1.5">
                  {colors.map((color) => (
                    <label key={color} title={color}
                      className="relative grid size-8 cursor-pointer place-items-center rounded-full border border-line hover:border-content has-checked:outline-2 has-checked:outline-offset-2 has-checked:outline-link has-focus-visible:ring-4 has-focus-visible:ring-link max-[881px]:size-7 max-[361px]:size-6"
                      style={{ backgroundColor: color, color: accentText(color) }}>
                      <input type="radio" className="sr-only" name="accent" value={color} aria-label={color}
                        checked={selectedColor === color} onChange={() => edit({ accentColor: color })} />
                      {selectedColor === color && <Check size={16} aria-hidden="true" />}
                    </label>
                  ))}
                </div>
                <div className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-2 has-aria-invalid:border-danger focus-within:border-link focus-within:ring-2 focus-within:ring-(--accent-ring)">
                  <label className="relative size-5 overflow-hidden rounded border border-line has-focus-visible:outline-2 has-focus-visible:outline-link"
                    style={{ backgroundColor: draft.accentColor }} title={messages.customColor}>
                    <input className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label={messages.customColor}
                      type="color" value={draft.accentColor} onChange={(event) => changeColor(event.target.value)} />
                  </label>
                  <input name="hex" type="text" autoComplete="off" spellCheck={false}
                    aria-label={messages.accentColor} aria-invalid={!validColor} aria-describedby={validColor ? undefined : 'hex-error'}
                    className="w-[7.5ch] bg-transparent p-0 font-mono text-[13px] text-content uppercase outline-none"
                    value={hex} onChange={(event) => changeColor(event.target.value.trim())} />
                </div>
              </div>
            </fieldset>
            <div className="grid gap-4 border-t border-line pt-5 [@media(height<760px)]:gap-3 [@media(height<760px)]:pt-3.5">
              <Choices name="theme" label={messages.widgetTheme} value={draft.theme}
                options={[['light', messages.light, Sun], ['dark', messages.dark, Moon]]}
                onChange={(theme) => edit({ theme })} />
              <label className={row}>
                <span className={labelStyle}>{messages.widgetLanguage}</span>
                <Select name="widgetLanguage" value={draft.language} onChange={(event) => {
                  const value = event.target.value;
                  if (value === 'auto' || value === 'tr' || value === 'en') edit({ language: value });
                }}>
                  <option value="auto">{messages.widgetAuto}</option>
                  <option value="en" lang="en">English</option>
                  <option value="tr" lang="tr">Türkçe</option>
                </Select>
              </label>
            </div>
          </fieldset>
        </div>
        <SettingsFooter error={error}>
          <button type="button" className="mr-auto inline-flex min-h-10 cursor-pointer items-center gap-1.5 bg-transparent p-0 text-[13px] font-medium text-muted hover:text-content"
            disabled={saving || atDefaults} onClick={() => edit(defaults)}>
            <RotateCcw size={14} aria-hidden="true" />{messages.resetWidget}
          </button>
          <div className="flex items-center gap-2">
            {!saving && (changed || !validColor) && (
              <Button variant="ghost" onClick={() => edit({ ...defaults, ...saved })}>{messages.restoreSaved}</Button>
            )}
            <Button type="submit" disabled={!changed || saving || !validColor}>{saving ? messages.saving : messages.saveWidget}</Button>
          </div>
        </SettingsFooter>
      </form>
      <WidgetPreview settings={draft} previewing={previewing} />
    </div>
  );
}
