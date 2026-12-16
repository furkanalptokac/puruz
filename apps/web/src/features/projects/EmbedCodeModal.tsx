import { Code2, Settings2 } from 'lucide-react';
import { useState } from 'react';
import angular from 'simple-icons/icons/angular.svg?inline';
import html from 'simple-icons/icons/html5.svg?inline';
import next from 'simple-icons/icons/nextdotjs.svg?inline';
import nuxt from 'simple-icons/icons/nuxt.svg?inline';
import react from 'simple-icons/icons/react.svg?inline';
import svelte from 'simple-icons/icons/svelte.svg?inline';
import vue from 'simple-icons/icons/vuedotjs.svg?inline';
import { getApiBaseUrl } from '../../api/client';
import { Modal } from '../../components/Modal';
import { Hint, Input } from '../../components/Fields';
import { useI18n } from '../../i18n';
import type { ProjectResponse } from '../../types/api';
import { InstallCode } from './InstallCode';
import { installCommand, installationSnippet, integrations, managers, type Integration, type PackageManager, type ScriptSource } from './installation';

interface EmbedCodeModalProps {
  open: boolean;
  project: ProjectResponse;
  onClose: () => void;
  onCustomize: () => void;
}

const logos: Record<Integration, [string, string]> = {
  html: [html, 'text-[#e4562b]'],
  react: [react, 'text-[#169dc5]'],
  vue: [vue, 'text-[#36a875]'],
  angular: [angular, 'text-[#e33866]'],
  svelte: [svelte, 'text-[#ff5421]'],
  next: [next, 'text-content'],
  nuxt: [nuxt, 'text-[#12b581]'],
  sveltekit: [svelte, 'text-[#ff5421]'],
};

function IntegrationPicker({ method, onChange }: { method: Integration; onChange: (method: Integration) => void }) {
  const { messages } = useI18n();
  return (
    <nav aria-label={messages.installMethod}
      className="min-h-0 overflow-y-auto border-r border-line bg-canvas px-3 py-5 max-[741px]:border-r-0 max-[741px]:border-b max-[741px]:px-2 max-[741px]:py-2">
      <h3 className="mx-3 mt-0 mb-3 text-[11px] font-semibold tracking-wider text-muted uppercase max-[741px]:hidden">{messages.installMethod}</h3>
      <div className="grid gap-1 max-[741px]:grid-cols-4">
        {(Object.keys(integrations) as Integration[]).map((id) => {
          const [image, color] = logos[id];
          return (
            <button key={id} type="button" aria-pressed={method === id} onClick={() => onChange(id)}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-transparent bg-transparent px-3 text-[13px] font-medium text-muted hover:text-content focus-visible:-outline-offset-2 aria-pressed:border-line aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-content aria-pressed:shadow-(--shadow-card) max-[741px]:min-h-12 max-[741px]:flex-col max-[741px]:justify-center max-[741px]:gap-1 max-[741px]:px-0 max-[741px]:text-[11px]">
              <span aria-hidden="true" className={`size-[18px] shrink-0 bg-current mask-contain mask-center mask-no-repeat ${color}`}
                style={{ maskImage: `url("${image}")` }} />
              {integrations[id].name}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function EmbedCodeModal({ open, project, onClose, onCustomize }: EmbedCodeModalProps) {
  const { messages } = useI18n();
  const [method, setMethod] = useState<Integration>('html');
  const [manager, setManager] = useState<PackageManager>('npm');
  const [source, setSource] = useState<ScriptSource>(import.meta.env.VITE_API_BASE_URL === '/' ? 'self' : 'cdn');
  const [label, setLabel] = useState('');

  if (!open) return null;
  const { file, adapter } = integrations[method];
  const snippet = installationSnippet(method, project.publicKey, getApiBaseUrl(), label, source);
  const command = installCommand(method, manager);

  return (
    <Modal size="embed" title={messages.install} icon={<Code2 size={18} />}
      description={<span className="block truncate" title={project.name}>{project.name}</span>}
      closeLabel={messages.closeInstall} onDismiss={onClose}>
      <div className="grid min-h-0 grid-cols-[184px_minmax(0,1fr)] max-[741px]:block max-[741px]:overflow-y-auto max-[741px]:overscroll-contain">
        <IntegrationPicker method={method} onChange={setMethod} />
        <div key={method} className="flex min-h-0 min-w-0 flex-col gap-5 overflow-y-auto overscroll-contain p-6 max-[881px]:p-4 max-[741px]:overflow-visible max-[541px]:gap-4">
          <section className="grid min-w-0 shrink-0 gap-2.5">
            <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 text-[14px] font-semibold">{adapter ? messages.installPackages : messages.scriptSource}</h3>
              {adapter ? (
                <div role="radiogroup" aria-label={messages.packageManager}
                  className="grid grid-cols-4 gap-0.5 rounded-lg border border-line bg-canvas p-0.5 max-[541px]:w-full">
                  {managers.map((name) => (
                    <label key={name}
                      className="relative flex min-h-7 cursor-pointer items-center justify-center rounded-md px-2.5 text-[12px] font-medium text-muted hover:text-content has-checked:bg-surface has-checked:font-semibold has-checked:text-content has-checked:shadow-(--shadow-card) has-focus-visible:outline-2 has-focus-visible:outline-link pointer-coarse:min-h-9 forced-colors:has-checked:outline">
                      <input type="radio" className="sr-only" name="packageManager" value={name}
                        checked={manager === name} onChange={() => setManager(name)} />
                      {name}
                    </label>
                  ))}
                </div>
              ) : (
                <div role="group" aria-label={messages.scriptSource} className="flex rounded-lg border border-line bg-canvas p-0.5">
                  {(['self', 'cdn'] as const).map(id => (
                    <button key={id} type="button" aria-pressed={source === id} onClick={() => setSource(id)}
                      className="min-h-7 cursor-pointer rounded-md border-0 bg-transparent px-3 text-[12px] font-medium text-muted hover:text-content aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-content aria-pressed:shadow-(--shadow-card)">
                      {id === 'self' ? messages.selfHosted : 'jsDelivr'}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Hint className="wrap-anywhere">{adapter ? messages.packageHint : source === 'self' ? messages.selfHostedHint : messages.cdnHint}</Hint>
            {command && <InstallCode value={command} />}
          </section>
          <div className="relative shrink-0 border-t border-line pt-4">
            <button type="button" onClick={onCustomize}
              className="absolute top-3.5 right-0 inline-flex cursor-pointer items-center gap-1.5 bg-transparent p-0 text-[12px] font-semibold text-link hover:underline">
              <Settings2 size={14} aria-hidden="true" />{messages.customizeWidget}
            </button>
            <Input label={messages.buttonLabel} hint={messages.buttonLabelHint} type="text" maxLength={80}
              placeholder={project.widgetSettings?.buttonLabel || messages.buttonLabelExample}
              value={label} onChange={(event) => setLabel(event.target.value)} />
          </div>
          <section className="flex min-h-[280px] min-w-0 flex-1 flex-col gap-2.5 max-[741px]:min-h-0 max-[741px]:flex-none">
            <div className="text-[13px] leading-relaxed wrap-anywhere text-muted">{messages.installSteps[method]}</div>
            <InstallCode value={snippet} file={file} />
          </section>
        </div>
      </div>
    </Modal>
  );
}
