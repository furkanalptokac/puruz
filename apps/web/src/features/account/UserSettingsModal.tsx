import { useTheme } from '../theme/ThemeContext';
import { EmailChangeForm } from './EmailChangeForm';
import { useToast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { Camera, KeyRound, Mail, Monitor, Trash2, User as UserIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { changePassword, updateProfile } from '../../api/users';
import { UserAvatar } from '../../components/UserAvatar';
import type { UserResponse } from '../../types/api';

interface UserSettingsModalProps {
  open: boolean;
  user: UserResponse;
  onClose: () => void;
  onUserUpdated: (user: UserResponse) => void;
}

const sections = [
  { id: 'profile', label: 'Profile', icon: UserIcon },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'security', label: 'Password', icon: KeyRound },
  { id: 'appearance', label: 'Appearance', icon: Monitor },
] as const;
type SettingsTab = typeof sections[number]['id'];

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is unavailable in this browser.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const webp = canvas.toDataURL('image/webp', 0.86);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function UserSettingsModal({
  open,
  user,
  onClose,
  onUserUpdated,
}: UserSettingsModalProps) {
  const notify = useToast();
  const { theme, setTheme } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setTab('profile');
    setShowPassword(false);
    setDisplayName(user.displayName);
    setAvatarUrl(user.avatarUrl ?? '');
    setProfileError(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);

  }, [open, user.id, user.displayName, user.avatarUrl]);

  if (!open) return null;


  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProfileError(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProfileError('Please choose a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Image must be smaller than 5 MB.');
      return;
    }

    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not process image.');
    }
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileSaving(true);
    setProfileError(null);

    try {
      const updated = await updateProfile({
        displayName: displayName.trim(),
        avatarUrl: avatarUrl.trim() || null,
      });
      onUserUpdated(updated);
      notify('Profile updated.');
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = Object.values(err.fieldErrors)[0];
        setProfileError(firstField ?? err.message);
      } else if (err instanceof Error) {
        setProfileError(err.message);
      } else {
        setProfileError('Failed to update profile.');
      }
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('Password updated successfully.');
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = Object.values(err.fieldErrors)[0];
        setPasswordError(firstField ?? err.message);
      } else if (err instanceof Error) {
        setPasswordError(err.message);
      } else {
        setPasswordError('Failed to update password.');
      }
    } finally {
      setPasswordSaving(false);
    }
  }

  const busy = profileSaving || passwordSaving;
  const profileChanged = displayName.trim() !== user.displayName || avatarUrl !== (user.avatarUrl ?? '');
  const section = sections.find((item) => item.id === tab)!;

  return (
    <Modal
        onDismiss={() => { if (!busy) onClose(); }}
        className="modal-dialog account-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-settings-title"
      >
        <div className="modal-header">
          <h2 id="user-settings-title" className="modal-title">Account settings</h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            disabled={busy}
            aria-label="Close settings"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className="account-layout">
          <div className="account-nav" role="tablist" aria-label="Account settings sections" aria-orientation="vertical">
            {sections.map(({ id, label, icon: Icon }, index) => (
              <button key={id} id={`account-tab-${id}`} role="tab" type="button"
                disabled={busy} aria-selected={tab === id} aria-controls="account-panel" tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)}
                onKeyDown={(event) => {
                  const targets: Record<string, number> = {
                    ArrowDown: (index + 1) % sections.length,
                    ArrowUp: (index + sections.length - 1) % sections.length,
                    Home: 0, End: sections.length - 1,
                  };
                  const next = sections[targets[event.key]];
                  if (!next) return;
                  event.preventDefault();
                  setTab(next.id);
                  document.getElementById(`account-tab-${next.id}`)?.focus();
                }}>
                <Icon size={16} aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          <div className="modal-body" role="tabpanel" id="account-panel" aria-labelledby={`account-tab-${tab}`}>
            <h3 className="account-heading">{section.label}</h3>
          {tab === 'profile' ? (
            <form className="stack-form" onSubmit={handleProfileSubmit} noValidate>
              <div className="photo-row">
                <button type="button" className="photo-picker" aria-label="Choose profile photo"
                  aria-describedby="photo-formats" title="Choose profile photo" onClick={() => fileInputRef.current?.click()}>
                  <UserAvatar name={displayName || user.displayName} avatarUrl={avatarUrl || null} size="lg" />
                  <Camera size={16} className="photo-picker-icon" aria-hidden="true" />
                </button>
                <div className="field">
                  <span>Profile photo</span>
                  <span className="field-hint" id="photo-formats">PNG, JPG or WebP up to 5 MB</span>
                </div>
                {avatarUrl && (
                  <button type="button" className="icon-btn icon-btn-sm icon-btn-danger"
                    aria-label="Remove profile photo" title="Remove profile photo" onClick={() => setAvatarUrl('')}>
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                )}
                <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden
                  onChange={(event) => void handleFileSelect(event)} />
              </div>

              <label className="field">
                <span>Display name</span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>


              <dl className="profile-summary">
                <div><dt>Sign-in email</dt><dd>{user.email}</dd></div>
                <div><dt>Member since</dt><dd>{new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</dd></div>
              </dl>
              {profileError && (
                <div className="alert-error" role="alert">
                  {profileError}
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={busy || !profileChanged || displayName.trim().length < 2}
                >
                  {profileSaving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : tab === 'security' ? (
            <form className="stack-form" onSubmit={handlePasswordSubmit} noValidate>
              <label className="field">
                <span>Current password</span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>

              <label className="field">
                <span>New password</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>

              <label className="field">
                <span>Confirm new password</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </label>

              <label className="password-visibility">
                <input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
                Show new passwords
              </label>
              {passwordError && (
                <div className="alert-error" role="alert">
                  {passwordError}
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={passwordSaving || !currentPassword || newPassword.length < 8}
                >
                  {passwordSaving ? 'Updating...' : 'Update password'}
                </button>
              </div>
            </form>
          ) : tab === 'appearance' ? (
            <fieldset className="theme-options">
              <legend>Dashboard theme</legend>
              {(['light', 'dark'] as const).map((mode) => (
                <label key={mode}>
                  <span className="theme-preview" data-theme={mode} aria-hidden="true">
                    <span /><span /><span />
                  </span>
                  <span className="theme-choice">
                    <input type="radio" name="theme" checked={theme === mode} onChange={() => setTheme(mode)} />
                    {mode === 'light' ? 'Light' : 'Dark'}
                  </span>
                </label>
              ))}
              <p className="field-hint">Changes apply immediately and are saved in this browser.</p>
            </fieldset>
          ) : null}
            <div hidden={tab !== 'email'}>
              <EmailChangeForm key={user.id} userId={user.id} currentEmail={user.email} />
            </div>
          </div>
        </div>
      </Modal>
  );
}
