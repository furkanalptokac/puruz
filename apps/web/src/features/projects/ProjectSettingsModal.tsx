import { Modal } from '../../components/Modal';
import { Check, Copy, KeyRound, RefreshCw, Settings, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../../api/client';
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
  const [name, setName] = useState(project.name);
  const [allowedOrigins, setAllowedOrigins] = useState(project.allowedOrigins ?? '');
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [confirmRotateOpen, setConfirmRotateOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    setName(project.name);
    setAllowedOrigins(project.allowedOrigins ?? '');
    setError(null);
    setSuccess(null);
    setCopied(false);
    setConfirmRotateOpen(false);
    setConfirmDeleteOpen(false);

  }, [open, project.id, project.name, project.allowedOrigins]);

  if (!open) return null;

  const busy = saving || rotating || deleting;


  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const updated = await updateProject(project.id, {
        name: name.trim(),
        allowedOrigins: allowedOrigins.trim() || undefined,
      });
      onProjectUpdated(updated);
      setSuccess('Project settings saved.');
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = Object.values(err.fieldErrors)[0];
        setError(firstField ?? err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Could not update project.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleRotateKey() {
    setRotating(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await rotateProjectKey(project.id);
      onProjectUpdated(updated);
      setConfirmRotateOpen(false);
      setSuccess('Public key rotated. Update your embedded widget with the new key.');
    } catch (err) {
      setConfirmRotateOpen(false);
      setError(err instanceof Error ? err.message : 'Could not rotate public key.');
    } finally {
      setRotating(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await deleteProject(project.id);
      setConfirmDeleteOpen(false);
      onProjectDeleted(project.id);
      onClose();
    } catch (err) {
      setConfirmDeleteOpen(false);
      setError(err instanceof Error ? err.message : 'Could not delete project.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleCopyKey() {
    try {
      await navigator.clipboard.writeText(project.publicKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <Modal
        onDismiss={() => { if (!busy) onClose(); }}
        className="modal-dialog modal-dialog-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-settings-title"
        >
          <div className="modal-header">
            <div className="modal-title-group">
              <div className="modal-icon" aria-hidden="true">
                <Settings size={18} strokeWidth={2} />
              </div>
              <div>
                <h2 id="project-settings-title" className="modal-title">
                  Project settings
                </h2>
                <p className="modal-subtitle">
                  Configure origins, rotate your public ingest key, or remove this project.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              disabled={busy}
              aria-label="Close project settings"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>

          <div className="modal-body stack-form">
            <form className="stack-form" onSubmit={handleSave} noValidate>
              <label className="field">
                <span>Project name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>

              <label className="field">
                <span>Allowed origins</span>
                <input
                  type="text"
                  value={allowedOrigins}
                  onChange={(e) => setAllowedOrigins(e.target.value)}
                  placeholder="https://app.example.com, https://example.com"
                  maxLength={1000}
                />
                <span className="field-hint">
                  Restrict which websites can submit bug reports with this project key. Leave blank
                  to allow any origin.
                </span>
              </label>

              <div className="settings-inline-actions">
                <button
                  type="submit"
                  className="btn-primary btn-sm"
                  disabled={busy || name.trim().length < 2}
                >
                  {saving ? 'Saving...' : 'Save settings'}
                </button>
              </div>
            </form>

            <div className="settings-section">
              <div className="settings-section-head">
                <KeyRound size={15} strokeWidth={2} aria-hidden="true" />
                <span>Public API key</span>
              </div>
              <div className="key-box">
                <code>{project.publicKey}</code>
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  onClick={() => void handleCopyKey()}
                  title={copied ? 'Copied' : 'Copy key'}
                  aria-label="Copy public key"
                >
                  {copied ? <Check size={14} strokeWidth={2.2} /> : <Copy size={14} strokeWidth={2} />}
                </button>
              </div>
              <div className="settings-row-split">
                <span className="field-hint">
                  If this key is abused by spam, rotate it to immediately revoke the old key.
                </span>
                <button
                  type="button"
                  className="btn-secondary btn-icon-inline"
                  onClick={() => setConfirmRotateOpen(true)}
                  disabled={busy}
                >
                  <RefreshCw size={13} strokeWidth={2} aria-hidden="true" />
                  <span>Rotate key</span>
                </button>
              </div>
            </div>

            <div className="settings-section settings-section-danger">
              <div className="settings-row-split">
                <div>
                  <strong className="danger-heading">Delete project</strong>
                  <p className="field-hint" style={{ margin: '2px 0 0' }}>
                    Permanently deletes this project and all of its bug reports.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-danger btn-icon-inline"
                  onClick={() => setConfirmDeleteOpen(true)}
                  disabled={busy}
                >
                  <Trash2 size={13} strokeWidth={2} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="alert-error" role="alert">
                {error}
              </div>
            )}
            {success && (
              <div className="alert-success" role="status">
                {success}
              </div>
            )}
          </div>
        </Modal>

      <ConfirmModal
        open={confirmRotateOpen}
        title="Rotate public key?"
        description="A new pk_... key will be generated immediately. Existing widgets using the old key will stop working until updated."
        confirmLabel="Rotate key"
        tone="primary"
        busy={rotating}
        onConfirm={handleRotateKey}
        onCancel={() => setConfirmRotateOpen(false)}
      />

      <ConfirmModal
        open={confirmDeleteOpen}
        title={`Delete "${project.name}"?`}
        description="This permanently deletes the project and all bug reports collected under it. This action cannot be undone."
        confirmLabel="Delete project"
        tone="danger"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}
