import { ArrowLeft, X } from 'lucide-react';
import { IconButton } from './Button';
import { useId, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { ToastRegion } from './Toast';

const sizes = {
  screenshot: 'max-w-[1100px] rounded-2xl',
  confirm: 'max-w-[420px] rounded-2xl',
  default: 'max-w-[480px] rounded-2xl',
  embed: 'h-[min(724px,calc(100dvh-32px))] max-w-[904px] rounded-2xl max-[741px]:h-dvh max-[741px]:max-h-dvh max-[741px]:w-full max-[741px]:rounded-none max-[741px]:border-0',
  project: 'h-[min(740px,calc(100dvh-32px))] max-w-[944px] rounded-2xl max-[781px]:h-dvh max-[781px]:max-h-dvh max-[781px]:w-full max-[781px]:rounded-none max-[781px]:border-0',
  account: 'h-[min(560px,calc(100dvh-32px))] max-w-[800px] rounded-2xl max-[641px]:h-dvh max-[641px]:max-h-dvh max-[641px]:w-full max-[641px]:rounded-none max-[641px]:border-0',
};

interface ModalProps {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  danger?: boolean;
  size?: keyof typeof sizes;
  busy?: boolean;
  backLabel?: string;
  closeLabel?: string;
  onDismiss: () => void;
  children: ReactNode;
}

export function Modal({
  title, description, icon, danger, size = 'default', busy, backLabel, closeLabel,
  onDismiss, children,
}: ModalProps) {
  const { messages } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const settings = size === 'account' || size === 'project' || size === 'embed';
  const layout = settings ? 'open:grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden' : 'overflow-y-auto';
  const header = settings
    ? 'items-center px-5 py-3.5 max-[541px]:px-4 max-[541px]:py-3'
    : 'items-start px-5.5 pt-5 pb-4';
  const tone = danger
    ? 'border-(--danger-border) bg-(--danger-bg) text-danger'
    : 'border-(--accent-border) bg-(--accent-soft) text-action';

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      role={size === 'confirm' ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={`max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] animate-modal border border-line bg-(--surface-elevated) p-0 text-content shadow-(--shadow-modal) backdrop:bg-(--backdrop) ${sizes[size]} ${layout}`}
      onCancel={(event) => { event.preventDefault(); if (!busy) onDismiss(); }}
      onClick={(event) => {
        if (busy || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) onDismiss();
      }}
    >
      <header className={`flex justify-between gap-3.5 border-b border-line ${header}`}>
        <div className={`flex min-w-0 gap-3 ${description ? 'items-start' : 'items-center'}`}>
          {backLabel ? (
            <IconButton className="mt-0.5" aria-label={backLabel} title={backLabel} onClick={onDismiss} disabled={busy}>
              <ArrowLeft size={18} aria-hidden="true" />
            </IconButton>
          ) : icon && (
            <div aria-hidden="true" className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-[10px] border ${tone}`}>
              {icon}
            </div>
          )}
          <div className="min-w-0 wrap-anywhere">
            <h2 id={titleId} className="m-0 text-[17px] font-bold">{title}</h2>
            {description && <p id={descriptionId} className="m-0 mt-1 text-[13px] leading-[1.45] text-muted">{description}</p>}
          </div>
        </div>
        <button type="button" aria-label={closeLabel ?? messages.closeDialog} onClick={onDismiss} disabled={busy}
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg bg-transparent text-muted transition-colors enabled:hover:bg-subtle enabled:hover:text-content">
          <X size={16} />
        </button>
      </header>
      {children}
      <ToastRegion />
    </dialog>
  );
}

export function ModalFooter({ children }: { children: ReactNode }) {
  return (
    <div className="mt-1 flex flex-wrap items-center justify-end gap-2.5 border-t border-line pt-3">
      {children}
    </div>
  );
}
