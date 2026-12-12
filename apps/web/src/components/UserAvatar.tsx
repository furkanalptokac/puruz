interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function UserAvatar({ name, avatarUrl, size = 'sm' }: UserAvatarProps) {
  const sizeClass = {
    sm: 'size-7 text-[11px]',
    md: 'size-10 text-[14px]',
    lg: 'size-16 text-[20px]',
  }[size];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full border border-line bg-subtle object-cover`}
      />
    );
  }

  return (
    <span className={`${sizeClass} inline-grid shrink-0 place-items-center rounded-full bg-(--ink) font-bold tracking-[.02em] text-(--paper) select-none`} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
