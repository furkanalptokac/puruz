import { requestError, useRequestError } from '../../i18n/useRequestError';
import { ErrorAlert } from '../../components/Fields';
import { Button } from '../../components/Button';
import { useI18n } from '../../i18n';
import { useState } from 'react';
import { confirmEmailChange } from '../../api/users';
import { PuruzLogo } from '../../components/PuruzLogo';

export function ConfirmEmailPage({ token }: { token: string }) {
  const { messages } = useI18n();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const { error, setError } = useRequestError();

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await confirmEmailChange(token);
      window.history.replaceState(null, '', window.location.pathname);
      setDone(true);
    } catch (err) {
      setError(requestError(err, 'confirmationFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4.5 py-19">
      <section className="flex w-full max-w-[410px] flex-col gap-3.5 border-t-3 border-action bg-surface p-[clamp(24px,5vw,40px)]">
        <PuruzLogo height={30} />
        <h1>{done ? messages.emailUpdated : messages.confirmChange}</h1>
        <p>{done ? messages.emailUpdatedHint : messages.confirmChangeHint}</p>
        {error && <ErrorAlert>{error}</ErrorAlert>}
        {!done && (
          <Button disabled={busy} onClick={() => void confirm()}>
            {busy ? messages.confirming : messages.confirmEmail}
          </Button>
        )}
        <a href="./" className="text-link">{messages.returnHome}</a>
      </section>
    </main>
  );
}
