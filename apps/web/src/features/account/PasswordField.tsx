import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ComponentProps } from 'react';
import { Input } from '../../components/Fields';
import { useI18n } from '../../i18n';

export function PasswordField(props: ComponentProps<typeof Input>) {
  const { messages } = useI18n();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!props.value) setVisible(false);
  }, [props.value]);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Input {...props} settings required type={visible ? 'text' : 'password'}
      action={
        <button type="button" aria-label={messages.showPassword} aria-pressed={visible} disabled={props.disabled}
          onClick={() => setVisible(!visible)}
          className="grid size-8 cursor-pointer place-items-center rounded-md bg-transparent text-muted hover:bg-subtle hover:text-content">
          <Icon size={16} aria-hidden="true" />
        </button>
      }
    />
  );
}
