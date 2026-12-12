import { requestError, useRequestError } from '../../i18n/useRequestError';
import { ModalFooter } from '../../components/Modal';
import { ErrorAlert, Hint, Input } from '../../components/Fields';
import { Button } from '../../components/Button';
import { useI18n } from '../../i18n';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { requestEmailChange } from '../../api/users';

const RESEND_DELAY_MS = 60_000;

function secondsLeft(deadline: number) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

export function EmailChangeForm({ currentEmail, userId }: { currentEmail: string; userId: string }) {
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

  const [step, setStep] = useState<'overview' | 'edit' | 'sent'>('overview');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const { error, setError } = useRequestError();
  const changed = email.trim().toLowerCase() !== currentEmail.toLowerCase();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || remaining > 0) return;
    setBusy(true);
    setError(null);
    try {
      await requestEmailChange(email.trim(), password);
      setPassword('');
      const next = Date.now() + RESEND_DELAY_MS;
      setDeadline(next);
      setRemaining(secondsLeft(next));
      sessionStorage.setItem(storageKey, String(next));
      setStep('sent');
    } catch (err) {
      setError(requestError(err, 'sendFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-5 wrap-anywhere">
      <div className="flex min-w-0 flex-col gap-2 text-[13px] font-semibold">
        <Hint>{messages.currentEmail}</Hint>
        <p className="m-0">{currentEmail}</p>
      </div>
      {step === 'overview' && (
        <>
          <Hint>{messages.changeEmailHint}</Hint>
          <Button variant="secondary" className="self-start" onClick={() => setStep('edit')}>{messages.changeEmail}</Button>
        </>
      )}
      {step !== 'overview' && (
        <form className="flex flex-col gap-5 border-t border-line pt-4" onSubmit={submit}>
          {step === 'edit' ? (
            <Input
              label={messages.newEmail}
              settings type="email" autoFocus autoComplete="email" required maxLength={255} value={email}
              disabled={busy} onChange={(event) => setEmail(event.target.value)}
            />
          ) : (
            <div role="status">
              <h3 className="m-0 text-[16px]">{messages.checkInbox}</h3>
              <Hint>{messages.sentTo(email.trim())}</Hint>
            </div>
          )}
          {(step === 'edit' || !remaining) && (
            <Input
              label={step === 'edit' ? messages.currentPassword : messages.resendPassword}
              settings type="password" required autoComplete="current-password" value={password}
              disabled={busy} onChange={(event) => setPassword(event.target.value)}
            />
          )}
          {step === 'edit' && (
            <Hint>{messages.verificationHint}</Hint>
          )}
          {error && <ErrorAlert>{error}</ErrorAlert>}
          <ModalFooter settings className={step === 'sent' ? '[&>button]:w-40 [&>button]:px-2.5 [&>button]:tabular-nums max-[541px]:[&>button]:w-full' : ''}>
            <Button variant="secondary" disabled={busy} onClick={() => {
              setPassword('');
              setError(null);
              if (step === 'sent') {
                setStep('edit');
              } else {
                setEmail('');
                setStep('overview');
              }
            }}>{step === 'sent' ? messages.editAddress : messages.cancel}</Button>
            <Button type="submit"
              disabled={busy || remaining > 0 || !changed || !email.trim() || !password}>
              {busy ? messages.sending : remaining ? countdown : step === 'sent' ? messages.resend : messages.sendLink}
            </Button>
          </ModalFooter>
        </form>
      )}
    </section>
  );
}
