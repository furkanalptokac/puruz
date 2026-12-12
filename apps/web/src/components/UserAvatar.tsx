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
  const sizeClass = `user-avatar user-avatar-${size}`;

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} user-avatar-img`}
      />
    );
  }

  return (
    <span className={sizeClass} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
