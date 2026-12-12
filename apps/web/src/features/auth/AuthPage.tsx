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
        notify('Signed in.');
      } else {
        await register({ email, password, displayName });
        notify('Account created.');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Something went wrong. Please try again.');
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
    <div className="auth-split">
      <div className="auth-theme-toggle">
        <ThemeToggle />
      </div>

      <main className="auth-card">
          <PuruzLogo height={34} />
          <div className="auth-heading">
            <h1>{mode === 'login' ? 'Sign in to Pürüz' : 'Create an account'}</h1>
          </div>
          <form className="auth-form-body" onSubmit={handleSubmit}>
            <div className="auth-fields-slot">
              {mode === 'register' && (
                <label className="field">
                  <span>Display name</span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Jane Doe"
                    autoComplete="name"
                    required
                  />
                  {fieldErrors.displayName && (
                    <span className="field-error">{fieldErrors.displayName}</span>
                  )}
                </label>
              )}

              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </label>

              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                />
                {fieldErrors.password && (
                  <span className="field-error">{fieldErrors.password}</span>
                )}
              </label>

              {errorMessage && (
                <div className="alert-error" role="alert">
                  {errorMessage}
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>
          <p className="auth-mode-switch">
            {mode === 'login' ? 'New to Pürüz?' : 'Already have an account?'}{' '}
            <button type="button" disabled={submitting}
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
      </main>
    </div>
  );
}
