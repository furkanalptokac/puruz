import { Modal } from './Modal';
import { AlertTriangle, X } from 'lucide-react';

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
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {

  if (!open) return null;


  return (
    <Modal
        onDismiss={() => { if (!busy) onCancel(); }}
        className="modal-dialog modal-dialog-sm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-desc"
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <div
              className={tone === 'danger' ? 'modal-icon modal-icon-danger' : 'modal-icon'}
              aria-hidden="true"
            >
              <AlertTriangle size={18} strokeWidth={2} />
            </div>
            <div>
              <h2 id="confirm-modal-title" className="modal-title">
                {title}
              </h2>
              <p id="confirm-modal-desc" className="modal-subtitle">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-footer modal-footer-plain">
            <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={tone === 'danger' ? 'btn-danger-solid' : 'btn-primary'}
              onClick={() => void onConfirm()}
              disabled={busy}
            >
              {busy ? 'Working...' : confirmLabel}
            </button>
          </div>
        </div>
      </Modal>
  );
}
