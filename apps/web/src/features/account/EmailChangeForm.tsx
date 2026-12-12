import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { requestEmailChange } from '../../api/users';

const RESEND_DELAY_MS = 60_000;

function secondsLeft(deadline: number) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

export function EmailChangeForm({ currentEmail, userId }: { currentEmail: string; userId: string }) {
  const storageKey = `puruz:email-resend:${userId}`;
  const [deadline, setDeadline] = useState(() => Number(sessionStorage.getItem(storageKey)) || 0);
  const [remaining, setRemaining] = useState(() => secondsLeft(deadline));
  const countdown = `Resend in ${remaining}s`;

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
  const [error, setError] = useState('');
  const changed = email.trim().toLowerCase() !== currentEmail.toLowerCase();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || remaining > 0) return;
    setBusy(true);
    setError('');
    try {
      await requestEmailChange(email.trim(), password);
      setPassword('');
      const next = Date.now() + RESEND_DELAY_MS;
      setDeadline(next);
      setRemaining(secondsLeft(next));
      sessionStorage.setItem(storageKey, String(next));
      setStep('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification email.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="stack-form email-settings">
      <div className="field">
        <span className="field-hint">Current sign-in email</span>
        <p>{currentEmail}</p>
      </div>
      {step === 'overview' && (
        <>
          <p className="field-hint">Changing your sign-in email requires your current password and access to the new inbox.</p>
          <button type="button" className="btn-secondary" onClick={() => setStep('edit')}>Change email</button>
        </>
      )}
      {step !== 'overview' && (
        <form className="stack-form settings-section" onSubmit={submit}>
          {step === 'edit' ? (
            <label className="field">New email address
              <input type="email" autoFocus autoComplete="email" required maxLength={255} value={email}
                disabled={busy} onChange={(event) => setEmail(event.target.value)} />
            </label>
          ) : (
            <div role="status">
              <h3>Check your inbox</h3>
              <p className="field-hint">We sent a verification link to {email.trim()}. It expires in 30 minutes.</p>
            </div>
          )}
          {(step === 'edit' || !remaining) && (
            <label className="field">{step === 'edit' ? 'Current password' : 'Enter your password to resend'}
              <input type="password" required autoComplete="current-password" value={password}
                disabled={busy} onChange={(event) => setPassword(event.target.value)} />
            </label>
          )}
          {step === 'edit' && (
            <p className="field-hint">Your sign-in email changes after you confirm the link sent to the new address.</p>
          )}
          {error && <div className="alert-error" role="alert">{error}</div>}
          <div className={step === 'sent' ? 'modal-footer resend-actions' : 'modal-footer'}>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => {
              setPassword('');
              setError('');
              if (step === 'sent') {
                setStep('edit');
              } else {
                setEmail('');
                setStep('overview');
              }
            }}>{step === 'sent' ? 'Edit address' : 'Cancel'}</button>
            <button type="submit" className="btn-primary"
              disabled={busy || remaining > 0 || !changed || !email.trim() || !password}>
              {busy ? 'Sending…' : remaining ? countdown : step === 'sent' ? 'Resend email' : 'Send verification link'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
