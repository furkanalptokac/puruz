import { DiagnosticSettingsPanel } from './DiagnosticSettingsPanel';
import { requestError, useRequestError } from '../../i18n/useRequestError';
import { Modal } from '../../components/Modal';
import { settingsBody, SettingsFooter, settingsForm } from '../../components/Settings';
import { OriginSettings } from './OriginSettings';
import { ErrorAlert, Hint, Input, LanguageSelect } from '../../components/Fields';
import { Button, IconButton } from '../../components/Button';
import { useI18n } from '../../i18n';
import { useToast } from '../../components/Toast';
import { Activity, Check, Copy, Eye, KeyRound, MessageSquare, RefreshCw, Settings, SlidersHorizontal, Trash2 } from 'lucide-react';
import { WidgetSettingsPanel } from './WidgetSettingsPanel';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { deleteProject, rotateProjectKey, updateProject } from '../../api/projects';
import { ConfirmModal } from '../../components/ConfirmModal';
import type { ProjectResponse } from '../../types/api';

const tabs = ['general', 'widget', 'diagnostics'] as const;
const icons = { general: SlidersHorizontal, widget: MessageSquare, diagnostics: Activity };

interface ProjectSettingsModalProps {
  initialTab: 'general' | 'widget';
  fromInstall: boolean;
  project: ProjectResponse;
  onClose: () => void;
  onProjectUpdated: (project: ProjectResponse) => void;
  onProjectDeleted: (projectId: string) => void;
}

function splitOrigins(value: string | null) {
  return (value ?? '').split(',').map((site) => site.trim());
}

function joinOrigins(sites: string[]) {
  return sites.map((site) => site.trim()).filter(Boolean).join(',');
}

export function ProjectSettingsModal({
  initialTab,
  fromInstall,
  project,
  onClose,
  onProjectUpdated,
  onProjectDeleted,
}: ProjectSettingsModalProps) {
  const { messages, formatDate } = useI18n();
  const notify = useToast();
  const [name, setName] = useState(project.name);
  const [restricted, setRestricted] = useState(Boolean(project.allowedOrigins?.trim()));
  const [sites, setSites] = useState(() => splitOrigins(project.allowedOrigins));
  const [widgetLanguage, setWidgetLanguage] = useState(project.widgetLanguage);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const { error, setError } = useRequestError();
  const [errorSection, setErrorSection] = useState<'settings' | 'key' | 'delete'>('settings');
  const [confirmRotateOpen, setConfirmRotateOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [tab, setTab] = useState<typeof tabs[number]>(initialTab);
  const [previewing, setPreviewing] = useState(false);
  const [savingWidget, setSavingWidget] = useState(false);
  const busy = saving || rotating || deleting || savingWidget;
  const languageChanged = !project.widgetSettings && widgetLanguage !== project.widgetLanguage;
  const allowedOrigins = restricted ? joinOrigins(sites) : '';
  const valid = name.trim().length >= 2 && allowedOrigins.length <= 1000 && (!restricted || Boolean(allowedOrigins));
  const changed = name.trim() !== project.name ||
    restricted !== Boolean(project.allowedOrigins?.trim()) ||
    allowedOrigins !== joinOrigins(splitOrigins(project.allowedOrigins)) ||
    languageChanged;

  function discard() {
    setName(project.name);
    setRestricted(Boolean(project.allowedOrigins?.trim()));
    setSites(splitOrigins(project.allowedOrigins));
    setWidgetLanguage(project.widgetLanguage);
    setError(null);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !changed || !valid) return;
    setSaving(true);
    setError(null);

    try {
      const updated = await updateProject(project.id, {
        name: name.trim(),
        allowedOrigins: allowedOrigins || undefined,
        widgetLanguage: languageChanged ? widgetLanguage : undefined,
      });
      setName(updated.name);
      setRestricted(Boolean(updated.allowedOrigins?.trim()));
      setSites(splitOrigins(updated.allowedOrigins));
      onProjectUpdated(updated);
      notify('projectSaved');
    } catch (err) {
      setErrorSection('settings');
      setError(requestError(err, 'projectFailed'));
    } finally {
      setSaving(false);
    }
  }

  async function handleRotateKey() {
    setRotating(true);
    setError(null);
    try {
      const updated = await rotateProjectKey(project.id);
      onProjectUpdated(updated);
      setConfirmRotateOpen(false);
      notify('rotated');
    } catch (err) {
      setConfirmRotateOpen(false);
      setErrorSection('key');
      setError(requestError(err, 'rotationFailed'));
    } finally {
      setRotating(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await deleteProject(project.id);
      notify('projectDeleted');
      setConfirmDeleteOpen(false);
      onProjectDeleted(project.id);
      onClose();
    } catch (err) {
      setConfirmDeleteOpen(false);
      setErrorSection('delete');
      setError(requestError(err, 'deleteProjectFailed'));
    } finally {
      setDeleting(false);
    }
  }

  async function handleCopyKey() {
    try {
      await navigator.clipboard.writeText(project.publicKey);
      if (errorSection === 'key') setError(null);
      notify('keyCopied');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setErrorSection('key');
      setError('copyFailed');
    }
  }

  return (
    <>
      <Modal
        size="project"
        title={messages.projectSettings}
        description={
          <span className="block truncate" title={project.name}>
            {project.name}
            <span className="max-[541px]:hidden"> · {messages.created} · {formatDate(new Date(project.createdAt))}</span>
          </span>
        }
        icon={<Settings size={18} />}
        busy={busy}
        backLabel={fromInstall ? messages.backToInstall : undefined}
        closeLabel={messages.closeProjectSettings}
        onDismiss={onClose}
      >
        <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
          <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line px-6 max-[541px]:px-4">
            <div className="flex gap-4 max-[541px]:gap-2" role="tablist" aria-label={messages.projectSettings}>
              {tabs.map((id, index) => {
                const Icon = icons[id];
                return (
                  <button key={id} id={`project-tab-${id}`} type="button" role="tab" disabled={busy}
                    aria-selected={tab === id} aria-controls={`project-panel-${id}`} tabIndex={tab === id ? 0 : -1}
                    className="flex cursor-pointer items-center gap-2 border-b-2 border-transparent bg-transparent px-1 py-3.5 text-[14px] font-semibold text-muted hover:text-content focus-visible:-outline-offset-2 aria-selected:border-link aria-selected:text-link max-[541px]:px-0.5 max-[541px]:text-[13px]"
                    onClick={() => { setTab(id); setPreviewing(false); }}
                    onKeyDown={(event) => {
                      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                      event.preventDefault();
                      const offset = event.key === 'ArrowLeft' ? -1 : 1;
                      const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[tabs.length - 1]
                        : tabs[(index + offset + tabs.length) % tabs.length];
                      setPreviewing(false);
                      setTab(next);
                      document.getElementById(`project-tab-${next}`)?.focus();
                    }}>
                    <Icon size={16} aria-hidden="true" className="max-[541px]:hidden" />
                    {messages[id]}
                  </button>
                );
              })}
            </div>
            {tab === 'widget' && project.widgetSettings && (
              <button type="button" aria-controls="widget-preview" aria-expanded={previewing}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-transparent px-1 py-2 text-[13px] font-semibold text-link min-[781px]:hidden"
                onClick={() => setPreviewing(!previewing)}>
                {previewing ? <SlidersHorizontal size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                <span className="max-[541px]:sr-only">{previewing ? messages.editWidget : messages.previewShort}</span>
              </button>
            )}
          </div>
          <div role="tabpanel" id="project-panel-general" aria-labelledby="project-tab-general"
            className="min-h-0 min-w-0" hidden={tab !== 'general'}>
            <form className={`${settingsForm} min-[781px]:grid-cols-[46%_minmax(0,1fr)]`} onSubmit={handleSave} noValidate>
              <div className="min-h-0 overflow-y-auto overscroll-contain min-[781px]:contents">
                <div className={settingsBody}>
                  <fieldset className="m-0 grid min-w-0 gap-5 p-0" disabled={busy}>
                    <Input label={messages.projectName} name="name" hint={messages.projectNameHint} settings
                      value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} required />
                    <div className="border-t border-line pt-5">
                      <OriginSettings restricted={restricted} onRestrict={setRestricted} sites={sites} onChange={setSites} />
                      {allowedOrigins.length > 1000 && <ErrorAlert>{messages.originsLength}</ErrorAlert>}
                    </div>
                    {!project.widgetSettings && widgetLanguage !== undefined && (
                      <LanguageSelect name="widgetLanguage" label={messages.widgetLanguage} hint={messages.widgetLanguageHint}
                        autoLabel={messages.visitorLanguage} value={widgetLanguage} onChange={setWidgetLanguage} />
                    )}
                  </fieldset>
                </div>

                <div className={`${settingsBody} row-span-2 border-l border-line bg-canvas max-[781px]:border-t max-[781px]:border-l-0`}>
                  <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 shadow-(--shadow-card) max-[881px]:p-4">
                    <div className="flex items-center gap-2">
                      <KeyRound size={16} className="text-muted" aria-hidden="true" />
                      <h3 className="m-0 text-[14px] font-semibold">{messages.publicKey}</h3>
                    </div>
                    <Hint>{messages.publicKeyHint}</Hint>
                    <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-line bg-canvas py-1.5 pr-1.5 pl-3">
                      <code className="select-all font-mono text-[12px] leading-relaxed wrap-anywhere">{project.publicKey}</code>
                      <IconButton small disabled={busy} onClick={() => void handleCopyKey()}
                        title={copied ? messages.copied : messages.copyKey} aria-label={messages.copyPublicKey}>
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                      </IconButton>
                    </div>
                    {error && errorSection === 'key' && <ErrorAlert>{error}</ErrorAlert>}
                    <div className="grid gap-3 border-t border-line pt-4">
                      <Hint>{messages.rotateHint}</Hint>
                      <Button variant="secondary" className="justify-self-start" disabled={busy} onClick={() => setConfirmRotateOpen(true)}>
                        <RefreshCw size={14} aria-hidden="true" />{messages.rotate}
                      </Button>
                    </div>
                  </section>
                  <section className="grid gap-3 rounded-xl border border-(--danger-border) bg-surface p-5 max-[881px]:p-4">
                    <div className="flex items-center gap-2 text-danger">
                      <Trash2 size={16} aria-hidden="true" />
                      <h3 className="m-0 text-[14px] font-semibold">{messages.dangerZone}</h3>
                    </div>
                    <Hint>{messages.deleteHint}</Hint>
                    {error && errorSection === 'delete' && <ErrorAlert>{error}</ErrorAlert>}
                    <Button variant="danger" className="justify-self-start" disabled={busy} onClick={() => setConfirmDeleteOpen(true)}>
                      {messages.deleteProject}
                    </Button>
                  </section>
                </div>
              </div>
              <SettingsFooter error={errorSection === 'settings' ? error : null}>
                {changed && <Button variant="ghost" disabled={busy} onClick={discard}>{messages.restoreSaved}</Button>}
                <Button type="submit" disabled={busy || !changed || !valid}>
                  {saving ? messages.saving : messages.saveSettings}
                </Button>
              </SettingsFooter>
            </form>
          </div>
          <div role="tabpanel" id="project-panel-widget" aria-labelledby="project-tab-widget"
            className="min-h-0 min-w-0" hidden={tab !== 'widget'}>
            {project.widgetSettings ? (
              <WidgetSettingsPanel previewing={previewing} projectId={project.id} saved={project.widgetSettings} saving={savingWidget}
                setSaving={setSavingWidget} onProjectUpdated={onProjectUpdated} />
            ) : <Hint className="p-6">{messages.widgetUpgrade}</Hint>}
          </div>
          <div role="tabpanel" id="project-panel-diagnostics" aria-labelledby="project-tab-diagnostics"
            className="min-h-0 min-w-0" hidden={tab !== 'diagnostics'}>
            {project.widgetSettings?.captureConsoleErrors !== undefined && project.widgetSettings.captureNetworkErrors !== undefined ? (
              <DiagnosticSettingsPanel projectId={project.id} saved={project.widgetSettings} saving={savingWidget}
                setSaving={setSavingWidget} onProjectUpdated={onProjectUpdated} />
            ) : <Hint className="p-6">{messages.widgetUpgrade}</Hint>}
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={confirmRotateOpen}
        title={messages.rotateTitle}
        description={messages.rotateWarning}
        confirmLabel={messages.rotate}
        tone="primary"
        busy={rotating}
        onConfirm={handleRotateKey}
        onCancel={() => setConfirmRotateOpen(false)}
      />

      <ConfirmModal
        open={confirmDeleteOpen}
        title={messages.deleteProjectTitle(project.name)}
        description={messages.deleteWarning}
        confirmLabel={messages.deleteProject}
        tone="danger"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}
