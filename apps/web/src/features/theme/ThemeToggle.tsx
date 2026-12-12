import { IconButton } from '../../components/Button';
import { messages } from '../../i18n';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <IconButton
      onClick={toggleTheme}
      aria-label={isDark ? messages.switchLight : messages.switchDark}
      title={isDark ? messages.switchLight : messages.switchDark}
    >
      {isDark ? <Sun size={16} strokeWidth={2} /> : <Moon size={16} strokeWidth={2} />}
    </IconButton>
  );
}
