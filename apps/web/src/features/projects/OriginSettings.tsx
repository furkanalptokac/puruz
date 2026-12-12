import { Globe2, ListChecks, Plus, X } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '../../components/Button';
import { ChoiceCard } from '../../components/Settings';
import { Hint } from '../../components/Fields';
import { useI18n } from '../../i18n';

interface OriginSettingsProps {
  restricted: boolean;
  sites: string[];
  onRestrict: (restricted: boolean) => void;
  onChange: (sites: string[]) => void;
}

export function OriginSettings({ restricted, sites, onRestrict, onChange }: OriginSettingsProps) {
  const { messages } = useI18n();
  const fields = useRef<HTMLDivElement>(null);

  function focusSite(index: number) {
    requestAnimationFrame(() => fields.current?.querySelectorAll('input')[index]?.focus());
  }

  function addSite() {
    const blank = sites.findIndex((site) => !site.trim());
    if (blank < 0) onChange([...sites, '']);
    focusSite(blank < 0 ? sites.length : blank);
  }

  return (
    <fieldset className="m-0 min-w-0 p-0">
      <legend className="mb-3 p-0 text-[13px] font-semibold">{messages.origins}</legend>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <ChoiceCard name="access" value="all" caption={messages.allSites} checked={!restricted} onChange={() => onRestrict(false)}>
          <Globe2 size={24} aria-hidden="true" className="group-has-checked:text-link" />
        </ChoiceCard>
        <ChoiceCard name="access" value="restricted" caption={messages.selectedSites} checked={restricted} onChange={() => onRestrict(true)}>
          <ListChecks size={24} aria-hidden="true" className="group-has-checked:text-link" />
        </ChoiceCard>
      </div>
      <Hint id="site-hint">{restricted ? messages.restrictOrigins : messages.allowAllHint}</Hint>
      {restricted && (
        <div ref={fields} className="mt-4 grid gap-2">
          {sites.map((site, index) => (
            <div key={index} className="flex min-w-0 items-center gap-1 rounded-lg border border-line bg-surface pr-1 focus-within:border-link focus-within:ring-3 focus-within:ring-(--accent-ring)">
              <input type="text" inputMode="url" name="allowedOrigins" autoComplete="off" spellCheck={false} autoCapitalize="none"
                aria-label={`${messages.siteAddress} ${index + 1}`} aria-describedby="site-hint"
                className="h-10 min-w-0 flex-1 bg-transparent px-3 text-[14px] text-content outline-none placeholder:text-muted"
                value={site} placeholder="https://app.example.com"
                onChange={(event) => {
                  const parts = event.target.value.split(',').map((part) => part.trimStart());
                  onChange([...sites.slice(0, index), ...parts, ...sites.slice(index + 1)]);
                  if (parts.length > 1) focusSite(index + parts.length - 1);
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  addSite();
                }} />
              {sites.length > 1 && (
                <button type="button" aria-label={`${messages.removeSite} ${index + 1}`}
                  className="grid size-8 cursor-pointer place-items-center rounded-md bg-transparent text-muted hover:bg-subtle hover:text-danger"
                  onClick={() => {
                    onChange(sites.filter((_, i) => i !== index));
                    focusSite(Math.min(index, sites.length - 2));
                  }}>
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
          <Button small variant="ghost" className="justify-self-start" onClick={addSite}>
            <Plus size={14} aria-hidden="true" />{messages.addSite}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
