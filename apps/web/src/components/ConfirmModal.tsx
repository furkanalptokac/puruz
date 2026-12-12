import { Modal } from './Modal';
import { Button } from './Button';
import { useI18n } from '../i18n';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { messages } = useI18n();

  if (!open) return null;

  return (
    <Modal
      size="confirm"
      title={title}
      description={description}
      icon={<AlertTriangle size={18} />}
      danger={tone === 'danger'}
      busy={busy}
      onDismiss={onCancel}
    >
      <div className="flex flex-wrap items-center justify-end gap-2.5 px-5.5 pt-5 pb-5.5">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          {cancelLabel ?? messages.cancel}
        </Button>
        <Button
          variant={tone === 'danger' ? 'destructive' : 'primary'}
          onClick={() => void onConfirm()}
          disabled={busy}
        >
          {busy ? messages.working : confirmLabel ?? messages.confirm}
        </Button>
      </div>
    </Modal>
  );
}
