import { useState } from 'react';
import { confirmEmailChange } from '../../api/users';
import { PuruzLogo } from '../../components/PuruzLogo';

export function ConfirmEmailPage({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await confirmEmailChange(token);
      window.history.replaceState(null, '', window.location.pathname);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email confirmation failed.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-split"><section className="auth-card stack-form">
    <PuruzLogo height={30} />
    <h1>{done ? 'Email address updated' : 'Confirm email change'}</h1>
    <p>{done ? 'You can now sign in with your new email address.' : 'Use this email address for future sign-ins to Pürüz?'}</p>
    {error && <div className="alert-error" role="alert">{error}</div>}
    {!done && <button className="btn-primary" disabled={busy} onClick={() => void confirm()}>
      {busy ? 'Confirming…' : 'Confirm email address'}
    </button>}
    <a href="./">Return to Pürüz</a>
  </section></main>;
}
