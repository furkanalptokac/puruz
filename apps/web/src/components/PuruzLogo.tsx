import { useTheme } from '../features/theme/ThemeContext';

interface PuruzLogoProps {
  variant?: 'horizontal' | 'symbol';
  forceDark?: boolean;
  height?: number;
  className?: string;
}

export function PuruzLogo({
  variant = 'horizontal',
  forceDark = false,
  height = 28,
  className = '',
}: PuruzLogoProps) {
  const { theme } = useTheme();
  const useDarkAsset = forceDark || theme === 'dark';

  const src =
    variant === 'symbol'
      ? '/brand/logo-symbol.svg'
      : useDarkAsset
        ? '/brand/logo-horizontal-dark.svg'
        : '/brand/logo-horizontal-light.svg';

  return (
    <img
      src={src}
      alt="Pürüz"
      height={height}
      className={className ? `brand-logo ${className}` : 'brand-logo'}
      style={{ height: `${height}px`, width: 'auto', display: 'block' }}
    />
  );
}
