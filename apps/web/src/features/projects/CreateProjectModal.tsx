import { Modal, ModalFooter } from '../../components/Modal';
import { ErrorAlert, Input } from '../../components/Fields';
import { Button } from '../../components/Button';
import { messages } from '../../i18n';
import { FolderPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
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

  useEffect(() => {
    if (!open) return;

    setName('');
    setAllowedOrigins('');
    setErrorMessage(null);
    setFieldErrors({});

  }, [open]);

  if (!open) return null;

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
        setErrorMessage(messages.createFailed);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      title={messages.newProject}
      description={messages.projectHint}
      icon={<FolderPlus size={18} />}
      busy={submitting}
      onDismiss={onClose}
    >
      <form className="flex flex-col gap-3.5 px-5.5 pt-5 pb-5.5" onSubmit={handleSubmit} noValidate>
        <Input
          label={<>{messages.projectName} <span className="text-action">*</span></>}
          hint={messages.projectNameHint}
          error={fieldErrors.name}
          autoFocus
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={messages.projectExample}
          maxLength={120}
          required
        />

        <Input
          label={messages.optionalOrigins}
          hint={messages.originsHint}
          error={fieldErrors.allowedOrigins}
          type="text"
          value={allowedOrigins}
          onChange={(e) => setAllowedOrigins(e.target.value)}
          placeholder="https://app.example.com, https://example.com"
          maxLength={1000}
        />

        {errorMessage && <ErrorAlert>{errorMessage}</ErrorAlert>}

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={submitting}
          >
            {messages.cancel}
          </Button>
          <Button
            type="submit"
            disabled={submitting || name.trim().length < 2}
          >
            {submitting ? messages.creatingProject : messages.createProject}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
