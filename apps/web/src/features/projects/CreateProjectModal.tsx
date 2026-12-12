import { FolderPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import { ApiError } from '../../api/client';

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, allowedOrigins: string) => Promise<void>;
}

export function CreateProjectModal({ open, onClose, onCreate }: CreateProjectModalProps) {
  const [name, setName] = useState('');
  const [allowedOrigins, setAllowedOrigins] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setName('');
    setAllowedOrigins('');
    setErrorMessage(null);
    setFieldErrors({});

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 10);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose, submitting]);

  if (!open) return null;

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && !submitting) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      await onCreate(name.trim(), allowedOrigins.trim());
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Could not create project. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={handleBackdropClick}
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
        aria-describedby="create-project-subtitle"
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon" aria-hidden="true">
              <FolderPlus size={18} strokeWidth={2} />
            </div>
            <div>
              <h2 id="create-project-title" className="modal-title">
                Create new project
              </h2>
              <p id="create-project-subtitle" className="modal-subtitle">
                Generate a dedicated public API key (<code className="inline-code">pk_…</code>) to
                collect bug reports from your site.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close dialog"
          >
            <X size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-body stack-form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>
              Project name <span className="required-mark">*</span>
            </span>
            <input
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Storefront Web, Marketing Site"
              maxLength={120}
              required
            />
            <span className="field-hint">
              Shown in your sidebar and used to group incoming bug reports.
            </span>
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
          </label>

          <label className="field">
            <span>Allowed origins (optional)</span>
            <input
              type="text"
              value={allowedOrigins}
              onChange={(e) => setAllowedOrigins(e.target.value)}
              placeholder="https://app.example.com, https://example.com"
              maxLength={1000}
            />
            <span className="field-hint">
              Comma-separated list of website origins allowed to submit reports. Leave blank to
              allow any origin during local development.
            </span>
            {fieldErrors.allowedOrigins && (
              <span className="field-error">{fieldErrors.allowedOrigins}</span>
            )}
          </label>

          {errorMessage && (
            <div className="alert-error" role="alert">
              {errorMessage}
            </div>
          )}

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || name.trim().length < 2}
            >
              {submitting ? 'Creating project...' : 'Create project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
