import { Keyboard } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useI18n } from '../../i18n';

export function ShortcutHelp({ onDismiss }: { onDismiss: () => void }) {
  const { messages } = useI18n();
  const keys = [
    ['/', messages.searchReports],
    ['J', messages.nextReport],
    ['K', messages.previousReport],
    ['C', messages.noteHint],
    [/Mac/i.test(navigator.platform) ? '⌘ Enter' : 'Ctrl Enter', messages.addNote],
    ['Esc', messages.leaveField],
    ['?', messages.shortcuts],
  ];
  return (
    <Modal title={messages.shortcuts} icon={<Keyboard size={18} />} onDismiss={onDismiss}>
      <dl className="m-0 px-5 py-3 text-[13px]">
        {keys.map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
            <dt>{label}</dt>
            <dd className="m-0 shrink-0"><kbd className="rounded-md border border-line bg-subtle px-2 py-1 font-mono text-xs">{key}</kbd></dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
