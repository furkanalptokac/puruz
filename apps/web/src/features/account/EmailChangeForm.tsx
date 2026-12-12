import { requestError, useRequestError } from '../../i18n/useRequestError';
import { Mail, MailCheck } from 'lucide-react';
import { SettingsFooter, settingsForm, settingsBody } from '../../components/Settings';
import { PasswordField } from './PasswordField';
import { Hint, Input } from '../../components/Fields';
import { Button } from '../../components/Button';
import { useI18n } from '../../i18n';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { requestEmailChange } from '../../api/users';

const RESEND_DELAY_MS = 60_000;

function secondsLeft(deadline: number) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

interface EmailChangeFormProps {
  currentEmail: string;
  userId: string;
  active: boolean;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}

export function EmailChangeForm({ currentEmail, userId, active, busy, setBusy }: EmailChangeFormProps) {
  const { messages, number } = useI18n();
  const storageKey = `puruz:email-resend:${userId}`;
  const [deadline, setDeadline] = useState(() => Number(sessionStorage.getItem(storageKey)) || 0);
  const [remaining, setRemaining] = useState(() => secondsLeft(deadline));
  const countdown = messages.resendIn(number.format(remaining));

  useEffect(() => {
    if (!deadline) return;
    function tick() {
      const seconds = secondsLeft(deadline);
      setRemaining(seconds);
      if (!seconds) {
        sessionStorage.removeItem(storageKey);
        setDeadline(0);
      }
    }
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [deadline, storageKey]);

  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, setError } = useRequestError();
  const changed = email.trim().toLowerCase() !== currentEmail.toLowerCase();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || remaining > 0 || !changed || !password || !email.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await requestEmailChange(email.trim(), password);
      setPassword('');
      const next = Date.now() + RESEND_DELAY_MS;
      setDeadline(next);
      setRemaining(secondsLeft(next));
      sessionStorage.setItem(storageKey, String(next));
      setSent(true);
    } catch (err) {
      setError(requestError(err, 'sendFailed'));
    } finally {
      setBusy(false);
    }
  }

  if (!active) return null;

  return (
    <form className={settingsForm} onSubmit={submit}>
      <div className={settingsBody}>
        <div className="flex shrink-0 items-center gap-3 rounded-xl border border-line bg-canvas p-4">
          <Mail size={19} className="shrink-0 text-muted" aria-hidden="true" />
          <div className="grid min-w-0 gap-1">
            <Hint>{messages.currentEmail}</Hint>
            <strong className="text-[14px] font-semibold wrap-anywhere">{currentEmail}</strong>
          </div>
        </div>
        {sent ? (
          <div className="flex items-start gap-3 pt-1" role="status">
            <MailCheck size={20} className="shrink-0 text-(--success)" aria-hidden="true" />
            <div className="grid gap-1.5 wrap-anywhere">
              <h3 className="m-0 text-[16px]">{messages.checkInbox}</h3>
              <Hint>{messages.sentTo(email.trim())}</Hint>
            </div>
          </div>
        ) : (
          <Input label={messages.newEmail} settings type="email" name="email" autoComplete="email"
            required maxLength={255} value={email} disabled={busy} onChange={(event) => setEmail(event.target.value)} />
        )}
        {(!sent || !remaining) && (
          <PasswordField label={sent ? messages.resendPassword : messages.currentPassword}
            name="currentPassword" autoComplete="current-password" value={password}
            disabled={busy} onChange={(event) => setPassword(event.target.value)} />
        )}
        {!sent && <Hint>{messages.verificationHint}</Hint>}
      </div>
      <SettingsFooter error={error} className={sent ? '[&>button]:w-40 [&>button]:px-2.5 [&>button]:tabular-nums max-[541px]:[&>button]:w-full' : ''}>
        {(sent || email || password) && (
          <Button variant="ghost" disabled={busy} onClick={() => {
            setPassword('');
            setError(null);
            if (!sent) setEmail('');
            setSent(false);
          }}>{sent ? messages.editAddress : messages.restoreSaved}</Button>
        )}
        <Button type="submit" disabled={busy || remaining > 0 || !changed || !email.trim() || !password}>
          {busy ? messages.sending : remaining ? countdown : sent ? messages.resend : messages.sendLink}
        </Button>
      </SettingsFooter>
    </form>
  );
}
