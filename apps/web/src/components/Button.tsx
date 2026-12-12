import type { ComponentPropsWithoutRef } from 'react';

const variants = {
  primary: 'border-transparent bg-action text-inverse enabled:hover:bg-(--accent-hover)',
  secondary: 'border-line bg-surface text-content enabled:hover:border-(--border-hover) enabled:hover:bg-subtle',
  danger: 'border-(--danger-border) bg-(--danger-bg) text-danger enabled:hover:bg-danger enabled:hover:text-(--on-danger)',
  quietDanger: 'border-transparent bg-transparent text-danger enabled:hover:bg-(--danger-bg)',
  destructive: 'border-transparent bg-danger text-(--on-danger) enabled:hover:bg-(--danger-solid-hover)',
  ghost: 'border-line bg-transparent text-muted enabled:hover:bg-subtle enabled:hover:text-content',
  accent: 'border-(--accent-border) bg-(--accent-soft) text-action enabled:hover:border-action enabled:hover:bg-action enabled:hover:text-inverse',
};

type ButtonProps = ComponentPropsWithoutRef<'button'>;

export function Button({
  variant = 'primary', small, className = '', type = 'button', ...props
}: ButtonProps & { variant?: keyof typeof variants; small?: boolean }) {
  const size = small ? 'min-h-8 pointer-coarse:min-h-10 px-2.5 py-1.25 text-[12px]' : 'min-h-10 px-3.5 py-2 text-[13px]';
  return (
    <button type={type} {...props}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border font-semibold transition-colors ${size} ${variants[variant]} ${className}`}
    />
  );
}

export function IconButton({
  danger, small, className = '', type = 'button', ...props
}: ButtonProps & { 'aria-label': string; danger?: boolean; small?: boolean }) {
  const hover = danger
    ? 'enabled:hover:border-(--danger-border) enabled:hover:bg-(--danger-bg) enabled:hover:text-danger'
    : 'enabled:hover:border-(--accent-border) enabled:hover:bg-(--accent-soft) enabled:hover:text-action';
  return (
    <button type={type} {...props}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-subtle p-0 text-muted transition-colors ${small ? 'size-7.5' : 'size-9'} ${hover} ${className}`}
    />
  );
}
