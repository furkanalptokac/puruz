import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { ErrorAlert } from './Fields';

export const settingsForm = 'grid h-full min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto]';
export const settingsBody = 'grid min-h-0 min-w-0 auto-rows-max grid-cols-1 content-start gap-5 overflow-y-auto overscroll-contain p-6 max-[881px]:px-4 max-[641px]:py-5';

export function SettingsFooter({ children, error, className = '' }: {
  children: ReactNode;
  error?: string | null;
  className?: string;
}) {
  return (
    <div className="grid gap-3 border-t border-line px-6 py-4 max-[881px]:px-4 [@media(height<760px)]:py-3">
      {error && <ErrorAlert>{error}</ErrorAlert>}
      <div className={`flex min-h-10 flex-wrap items-center justify-end gap-2 ${className}`}>
        {children}
      </div>
    </div>
  );
}

export function ChoiceCard({ name, value, checked, onChange, children, caption }: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
  caption: ReactNode;
}) {
  return (
    <label className="group relative grid min-w-0 cursor-pointer grid-cols-1 justify-items-center gap-2.5 rounded-xl border border-line bg-surface px-2 pt-4 pb-3 text-[12px] font-medium text-muted transition-colors hover:border-(--border-hover) has-checked:border-link has-checked:bg-(--selection) has-checked:text-content has-checked:ring-1 has-checked:ring-link has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-link">
      <input type="radio" className="sr-only" name={name} value={value} checked={checked} onChange={onChange} />
      <span aria-hidden="true" className="absolute top-2 right-2 grid size-3.5 place-items-center rounded-full border border-line group-has-checked:border-link group-has-checked:bg-link">
        <Check size={10} strokeWidth={3} className="invisible text-surface group-has-checked:visible" />
      </span>
      {children}
      {caption}
    </label>
  );
}
