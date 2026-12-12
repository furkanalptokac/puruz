import { ErrorAlert, Input } from '../../components/Fields';
import { Button } from '../../components/Button';
import { messages } from '../../i18n';
import { useToast } from '../../components/Toast';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { PuruzLogo } from '../../components/PuruzLogo';
import { ThemeToggle } from '../theme/ThemeToggle';
import { useAuth } from './AuthContext';

type AuthMode = 'login' | 'register';

export function AuthPage() {
  const notify = useToast();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      if (mode === 'login') {
        await login({ email, password });
        notify(messages.signedIn);
      } else {
        await register({ email, password, displayName });
        notify(messages.accountCreated);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(messages.retryError);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setFieldErrors({});
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4.5 py-19">
      <div className="absolute top-5 right-5.5">
        <ThemeToggle />
      </div>

      <main className="w-full max-w-[410px] border-t-3 border-action bg-surface p-[clamp(24px,5vw,40px)]">
        <PuruzLogo height={34} />
        <h1 className="m-0 mt-8 mb-5 text-[26px] tracking-[-.04em]">{mode === 'login' ? messages.signInTitle : messages.registerTitle}</h1>
        <form className="flex flex-col gap-4.5" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-3.5">
            {mode === 'register' && (
              <Input
                label={messages.displayName}
                error={fieldErrors.displayName}
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={messages.nameExample}
                autoComplete="name"
                required
              />
            )}

            <Input
              label={messages.email}
              error={fieldErrors.email}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={messages.emailExample}
              autoComplete="email"
              required
            />

            <Input
              label={messages.password}
              error={fieldErrors.password}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? messages.passwordHint : messages.yourPassword}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />

            {errorMessage && <ErrorAlert>{errorMessage}</ErrorAlert>}
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting
              ? mode === 'login'
                ? messages.signingIn
                : messages.registering
              : mode === 'login'
                ? messages.signIn
                : messages.register}
          </Button>
        </form>
        <p className="m-0 mt-6 border-t border-line pt-4 text-[13px] text-muted">
          {mode === 'login' ? messages.newHere : messages.alreadyRegistered}{' '}
          <button className="cursor-pointer border-0 bg-transparent p-1 text-[13px] font-semibold text-link hover:underline"
            type="button" disabled={submitting}
            onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? messages.registerTitle : messages.signIn}
          </button>
        </p>
      </main>
    </div>
  );
}
