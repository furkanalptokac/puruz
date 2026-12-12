import { useState } from 'react';
import type { FormEvent } from 'react';
import { changePassword } from '../../api/users';
import { Button } from '../../components/Button';
import { SettingsFooter, settingsBody, settingsForm } from '../../components/Settings';
import { useToast } from '../../components/Toast';
import { useI18n } from '../../i18n';
import { requestError, useRequestError } from '../../i18n/useRequestError';
import { PasswordField } from './PasswordField';

interface PasswordSettingsProps {
  active: boolean;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}

export function PasswordSettings({ active, busy, setBusy }: PasswordSettingsProps) {
  const { messages } = useI18n();
  const notify = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [checked, setChecked] = useState(false);
  const { error, setError } = useRequestError();
  const mismatch = checked && next !== repeat;

  function reset() {
    setCurrent('');
    setNext('');
    setRepeat('');
    setChecked(false);
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !current || next.length < 8 || !repeat) return;
    setChecked(true);
    setError(null);
    if (next !== repeat) {
      event.currentTarget.querySelector<HTMLInputElement>('[name="confirmPassword"]')?.focus();
      return;
    }
    setBusy(true);
    try {
      await changePassword({ currentPassword: current, newPassword: next });
      reset();
      notify('passwordUpdated');
    } catch (err) {
      setError(requestError(err, 'passwordFailed'));
    } finally {
      setBusy(false);
    }
  }

  if (!active) return null;

  return (
    <form className={settingsForm} onSubmit={submit} noValidate>
      <div className={settingsBody}>
        <PasswordField label={messages.currentPassword} name="currentPassword" autoComplete="current-password"
          value={current} disabled={busy} onChange={(event) => setCurrent(event.target.value)} />
        <div className="grid gap-5 border-t border-line pt-5">
          <PasswordField label={messages.newPassword} hint={messages.passwordHint} name="newPassword" autoComplete="new-password"
            value={next} minLength={8} disabled={busy} onChange={(event) => setNext(event.target.value)} />
          <PasswordField label={messages.repeatPassword} name="confirmPassword" autoComplete="new-password"
            value={repeat} disabled={busy} onChange={(event) => setRepeat(event.target.value)}
            onBlur={() => { if (repeat) setChecked(true); }} error={mismatch ? messages.passwordMismatch : undefined} />
        </div>
      </div>
      <SettingsFooter error={error}>
        {(current || next || repeat) && <Button variant="ghost" onClick={reset} disabled={busy}>{messages.restoreSaved}</Button>}
        <Button type="submit" disabled={busy || !current || next.length < 8 || !repeat || mismatch}>
          {busy ? messages.updating : messages.updatePassword}
        </Button>
      </SettingsFooter>
    </form>
  );
}
