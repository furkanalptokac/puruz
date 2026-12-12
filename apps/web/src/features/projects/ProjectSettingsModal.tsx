import { requestError, useRequestError } from '../../i18n/useRequestError';
import { Modal, settingsBody } from '../../components/Modal';
import { ErrorAlert, Hint, Input, LanguageSelect } from '../../components/Fields';
import { Button, IconButton } from '../../components/Button';
import { useI18n } from '../../i18n';
import { useToast } from '../../components/Toast';
import { Check, Copy, KeyRound, MessageSquare, RefreshCw, Settings, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { deleteProject, rotateProjectKey, updateProject } from '../../api/projects';
import { ConfirmModal } from '../../components/ConfirmModal';
import type { ProjectResponse } from '../../types/api';

interface ProjectSettingsModalProps {
  open: boolean;
  project: ProjectResponse;
  onClose: () => void;
  onProjectUpdated: (project: ProjectResponse) => void;
  onProjectDeleted: (projectId: string) => void;
}

export function ProjectSettingsModal({
  open,
  project,
  onClose,
  onProjectUpdated,
  onProjectDeleted,
}: ProjectSettingsModalProps) {
  const { messages, shortDate } = useI18n();
  const notify = useToast();
  const [name, setName] = useState(project.name);
  const [allowedOrigins, setAllowedOrigins] = useState(project.allowedOrigins ?? '');
  const [widgetLanguage, setWidgetLanguage] = useState(project.widgetLanguage);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const { error, setError } = useRequestError();
  const [errorSection, setErrorSection] = useState<'settings' | 'key' | 'delete'>('settings');
  const [confirmRotateOpen, setConfirmRotateOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    setName(project.name);
    setWidgetLanguage(project.widgetLanguage);
    setAllowedOrigins(project.allowedOrigins ?? '');
    setError(null);
    setCopied(false);
    setConfirmRotateOpen(false);
    setConfirmDeleteOpen(false);

  }, [open, project.id, project.name, project.allowedOrigins, project.widgetLanguage]);

  if (!open) return null;

  const busy = saving || rotating || deleting;
  const changed = name.trim() !== project.name ||
    allowedOrigins.trim() !== (project.allowedOrigins ?? '') ||
    widgetLanguage !== project.widgetLanguage;

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const updated = await updateProject(project.id, {
        name: name.trim(),
        allowedOrigins: allowedOrigins.trim() || undefined,
        widgetLanguage: widgetLanguage !== project.widgetLanguage ? widgetLanguage : undefined,
      });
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
      notify('keyCopied');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <Modal
        size="project"
        title={messages.projectSettings}
        description={`${project.name} · ${messages.created} · ${shortDate.format(new Date(project.createdAt))}`}
        icon={<Settings size={18} />}
        busy={busy}
        closeLabel={messages.closeProjectSettings}
        onDismiss={onClose}
      >
        <div className={`${settingsBody} flex flex-col gap-5`}>
          <form className="flex flex-col gap-5" onSubmit={handleSave} noValidate>
            <Input
              label={messages.projectName}
              settings
              type="text"
              disabled={busy}
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={120}
              required
            />

            <Input
              label={messages.origins}
              hint={messages.restrictOrigins}
              settings
              type="text"
              disabled={busy}
              value={allowedOrigins}
              onChange={(e) => setAllowedOrigins(e.target.value)}
              placeholder="https://app.example.com, https://example.com"
              maxLength={1000}
            />

            <section aria-labelledby="widget-heading" className="grid gap-3.5 border-t border-line pt-5">
              <h3 id="widget-heading" className="m-0 flex items-center gap-2 text-[14px] font-semibold">
                <MessageSquare size={15} aria-hidden="true" />
                {messages.widget}
              </h3>
              {widgetLanguage === undefined ? (
                <Hint>{messages.widgetUpgrade}</Hint>
              ) : (
                <LanguageSelect
                  name="widgetLanguage"
                  label={messages.widgetLanguage}
                  hint={widgetLanguage === 'auto' ? messages.widgetLanguageHint : messages.fixedLanguageHint}
                  autoLabel={messages.visitorLanguage}
                  value={widgetLanguage}
                  onChange={setWidgetLanguage}
                  disabled={busy}
                />
              )}
            </section>

            {error && errorSection === 'settings' && <ErrorAlert>{error}</ErrorAlert>}
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={busy || !changed || name.trim().length < 2}
              >
                {saving ? messages.saving : messages.saveSettings}
              </Button>
            </div>
          </form>

          <div className="flex flex-col gap-3.5 border-t border-line pt-5.5">
            <div className="flex items-center gap-1.75 text-[13px] font-semibold text-content">
              <KeyRound size={15} strokeWidth={2} aria-hidden="true" />
              <span>{messages.publicKey}</span>
            </div>
            {error && errorSection === 'key' && <ErrorAlert>{error}</ErrorAlert>}
            <div className="flex items-center justify-between gap-2.5 rounded-[9px] border border-line bg-subtle py-2 pr-2.5 pl-3">
              <code className="overflow-x-auto font-mono text-[12px] text-content">{project.publicKey}</code>
              <IconButton
                small
                onClick={() => void handleCopyKey()}
                title={copied ? messages.copied : messages.copyKey}
                aria-label={messages.copyPublicKey}
              >
                {copied ? <Check size={14} strokeWidth={2.2} /> : <Copy size={14} strokeWidth={2} />}
              </IconButton>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_max-content] items-center justify-between gap-3.5 max-[481px]:grid-cols-1 max-[481px]:justify-items-start">
              <Hint>{messages.rotateHint}</Hint>
              <Button
                variant="secondary"
                onClick={() => setConfirmRotateOpen(true)}
                disabled={busy}
              >
                <RefreshCw size={13} strokeWidth={2} aria-hidden="true" />
                <span>{messages.rotate}</span>
              </Button>
            </div>
          </div>

          {error && errorSection === 'delete' && <ErrorAlert>{error}</ErrorAlert>}
          <div className="rounded-xl border border-(--danger-border) p-4.5">
            <div className="grid grid-cols-[minmax(0,1fr)_max-content] items-center justify-between gap-3.5 max-[481px]:grid-cols-1 max-[481px]:justify-items-start">
              <div>
                <strong className="text-[13px] text-danger">{messages.deleteProject}</strong>
                <Hint className="m-0 mt-0.5">
                  {messages.deleteHint}
                </Hint>
              </div>
              <Button
                variant="danger"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={busy}
              >
                <Trash2 size={13} strokeWidth={2} aria-hidden="true" />
                <span>{messages.remove}</span>
              </Button>
            </div>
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
