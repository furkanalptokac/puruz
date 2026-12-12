import { useI18n, type LanguagePreference } from '../i18n';
import { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

const control = 'min-w-0 border border-line text-content transition focus:border-link focus:outline-hidden focus:ring-3 focus:ring-(--accent-ring)';

type InputProps = ComponentPropsWithoutRef<'input'> & {
  label: ReactNode;
  settings?: boolean;
  hint?: string;
  error?: string;
  action?: ReactNode;
};

export function Input({ label, settings, hint, error, action, className = '', ...props }: InputProps) {
  const { messages } = useI18n();
  const id = useId();
  const inputId = props.id ?? id;
  const description = [props['aria-describedby'], hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean).join(' ');
  const layout = settings ? 'gap-2 font-semibold' : 'gap-1.5 font-medium';
  const surface = settings ? 'min-h-10.5 rounded-lg bg-surface' : 'rounded-lg bg-surface';
  const field = (
    <input
      {...props}
      id={inputId}
      onInvalid={(event) => {
        const input = event.currentTarget;
        if (input.validity.valueMissing) input.setCustomValidity(messages.requiredField);
        else if (input.validity.typeMismatch && input.type === 'email') input.setCustomValidity(messages.invalidEmail);
        props.onInvalid?.(event);
      }}
      onInput={(event) => {
        event.currentTarget.setCustomValidity('');
        props.onInput?.(event);
      }}
      aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={description || undefined}
      className={`${control} ${surface} w-full pl-2.75 ${action ? 'pr-11' : 'pr-2.75'} py-2.25 text-[14px] placeholder:text-muted placeholder:opacity-80 aria-invalid:border-danger ${className}`}
    />
  );
  return (
    <div className={`flex min-w-0 flex-col text-[13px] ${layout}`}>
      <label htmlFor={inputId}>{label}</label>
      {action ? (
        <div className="relative">
          {field}
          <div className="absolute inset-y-0 right-1 flex items-center">{action}</div>
        </div>
      ) : field}
      {hint && <Hint id={`${id}-hint`}>{hint}</Hint>}
      {error && <span id={`${id}-error`} className="text-[12px] font-medium text-danger">{error}</span>}
    </div>
  );
}

export function Select({ className = '', compact, ...props }: ComponentPropsWithoutRef<'select'> & { compact?: boolean }) {
  const size = compact ? 'py-1.75 text-[13px] font-semibold' : 'w-full py-2.25 text-[14px]';
  return (
    <span className={`relative min-w-0 ${className}`}>
      <select {...props} className={`${control} ${size} min-h-9 cursor-pointer appearance-none rounded-lg bg-surface pr-10 pl-3 forced-colors:appearance-auto`} />
      <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted forced-colors:hidden" />
    </span>
  );
}

interface LanguageSelectProps {
  name: string;
  label: string;
  hint: string;
  autoLabel: string;
  value: LanguagePreference;
  disabled?: boolean;
  onChange: (value: LanguagePreference) => void;
}

export function LanguageSelect({ name, label, hint, autoLabel, value, disabled, onChange }: LanguageSelectProps) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-2">
      <label className="text-[13px] font-semibold" htmlFor={id}>{label}</label>
      <Select id={id} name={name} value={value} disabled={disabled} aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (next === 'auto' || next === 'en' || next === 'tr') onChange(next);
        }}>
        <option value="auto">{autoLabel}</option>
        <option value="en" lang="en">English</option>
        <option value="tr" lang="tr">Türkçe</option>
      </Select>
      <Hint id={`${id}-hint`}>{hint}</Hint>
    </div>
  );
}

export function Hint({ className = '', ...props }: ComponentPropsWithoutRef<'span'>) {
  return <span {...props} className={`block text-[12px] leading-[1.45] font-normal text-muted ${className}`} />;
}

export function ErrorAlert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="wrap-anywhere rounded-lg border border-(--danger-border) bg-(--danger-bg) px-3 py-2.5 text-[13px] text-danger">
      {children}
    </div>
  );
}
