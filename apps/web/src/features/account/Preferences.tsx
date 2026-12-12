import { CheckCircle2, Monitor, Moon, Sun } from 'lucide-react';
import { Hint } from '../../components/Fields';
import { ChoiceCard, settingsBody, SettingsFooter, settingsForm } from '../../components/Settings';
import { setLanguage, useI18n } from '../../i18n';
import { useTheme, type Theme } from '../theme/ThemeContext';

function ThemePreview({ mode }: { mode: Theme }) {
  return (
    <div data-theme={mode} aria-hidden="true"
      className="theme-preview mt-2 grid h-24 w-[85%] grid-cols-[25%_1fr] grid-rows-[20%_1fr] overflow-hidden rounded-lg border border-line bg-canvas shadow-(--shadow-card) max-[481px]:h-18">
      <div className="col-span-2 flex items-center gap-1 border-b border-line bg-surface px-2">
        <span className="size-1 rounded-full bg-muted" />
        <span className="size-1 rounded-full bg-line" />
        <span className="size-1 rounded-full bg-line" />
        <span className="ml-auto size-2 rounded-full bg-link" />
      </div>
      <div className="flex flex-col gap-2 border-r border-line bg-navigation px-[15%] pt-3">
        <span className="h-1.5 rounded-sm bg-link" />
        <span className="h-1 rounded-sm bg-line" />
        <span className="h-1 w-2/3 rounded-sm bg-line" />
      </div>
      <div className="flex flex-col justify-evenly px-[10%]">
        <div className="h-1.5 w-2/3 rounded-sm bg-muted" />
        {[1, 2].map((row) => (
          <div key={row} className="flex h-1/4 items-center gap-1.5 rounded border border-line bg-surface px-[6%]">
            <span className="size-1.5 rounded-full bg-(--success)" />
            <span className="h-1 w-1/2 rounded-sm bg-line" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Preferences() {
  const { messages, preference } = useI18n();
  const { theme, setTheme } = useTheme();

  return (
    <div className={settingsForm}>
      <div className={settingsBody}>
        <fieldset className="m-0 min-w-0 p-0">
          <legend className="mb-3 p-0 text-[13px] font-semibold">{messages.dashboardTheme}</legend>
          <div className="grid grid-cols-2 gap-3">
            {(['light', 'dark'] as const).map((mode) => {
              const Icon = mode === 'light' ? Sun : Moon;
              return (
                <ChoiceCard key={mode} name="theme" value={mode} checked={theme === mode} onChange={() => setTheme(mode)}
                  caption={<span className="inline-flex items-center gap-1.5 text-[13px]"><Icon size={15} aria-hidden="true" />{messages[mode]}</span>}>
                  <ThemePreview mode={mode} />
                </ChoiceCard>
              );
            })}
          </div>
        </fieldset>
        <div className="border-t border-line pt-5">
          <fieldset className="m-0 min-w-0 p-0" aria-describedby="language-hint">
            <legend className="mb-3 p-0 text-[13px] font-semibold">{messages.dashboardLanguage}</legend>
            <div className="mb-2 grid grid-cols-[1.5fr_1fr_1fr] gap-1 rounded-lg border border-line bg-canvas p-1">
              {(['auto', 'en', 'tr'] as const).map((language) => (
                <label key={language} lang={language === 'auto' ? undefined : language}
                  className="relative flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md text-center text-[13px] font-medium text-muted hover:text-content has-checked:bg-surface has-checked:font-semibold has-checked:text-content has-checked:shadow-(--shadow-card) has-focus-visible:outline-2 has-focus-visible:outline-link forced-colors:has-checked:outline max-[481px]:text-[12px]">
                  <input type="radio" name="language" value={language} className="sr-only"
                    checked={preference === language} onChange={() => setLanguage(language)} />
                  {language === 'auto' && <Monitor size={15} aria-hidden="true" className="max-[481px]:hidden" />}
                  {language === 'auto' ? messages.browserLanguage : language === 'en' ? 'English' : 'Türkçe'}
                </label>
              ))}
            </div>
            <Hint id="language-hint">{messages.languageHint}</Hint>
          </fieldset>
        </div>
      </div>
      <SettingsFooter>
        <div className="mr-auto flex items-center gap-2 text-[13px] text-muted">
          <CheckCircle2 size={16} className="shrink-0 text-(--success)" aria-hidden="true" />
          {messages.themeHint}
        </div>
      </SettingsFooter>
    </div>
  );
}
