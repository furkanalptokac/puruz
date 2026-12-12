import { Modal } from '../../components/Modal';
import { KeyRound, Trash2, Upload, User as UserIcon, X } from 'lucide-react';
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

type SettingsTab = 'profile' | 'security';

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
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setTab('profile');
    setDisplayName(user.displayName);
    setAvatarUrl(user.avatarUrl ?? '');
    setProfileError(null);
    setProfileSuccess(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);
    setPasswordSuccess(null);

  }, [open, user.id, user.displayName, user.avatarUrl]);

  if (!open) return null;


  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProfileError(null);
    setProfileSuccess(null);

    if (!file.type.startsWith('image/')) {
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
    setProfileSuccess(null);

    try {
      const updated = await updateProfile({
        displayName: displayName.trim(),
        avatarUrl: avatarUrl.trim() || null,
      });
      onUserUpdated(updated);
      setProfileSuccess('Profile updated.');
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
    setPasswordSuccess(null);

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
      setPasswordSuccess('Password updated successfully.');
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

  return (
    <Modal
        onDismiss={() => { if (!busy) onClose(); }}
        className="modal-dialog modal-dialog-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-settings-title"
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <UserAvatar name={displayName || user.displayName} avatarUrl={avatarUrl || null} size="md" />
            <div>
              <h2 id="user-settings-title" className="modal-title">
                Account settings
              </h2>
              <p className="modal-subtitle">{user.email}</p>
            </div>
          </div>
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

        <div className="modal-tabs" role="tablist" aria-label="Account settings sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'profile'}
            className={tab === 'profile' ? 'modal-tab active' : 'modal-tab'}
            onClick={() => setTab('profile')}
          >
            <UserIcon size={14} strokeWidth={2} aria-hidden="true" />
            <span>Profile &amp; Avatar</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'security'}
            className={tab === 'security' ? 'modal-tab active' : 'modal-tab'}
            onClick={() => setTab('security')}
          >
            <KeyRound size={14} strokeWidth={2} aria-hidden="true" />
            <span>Password</span>
          </button>
        </div>

        <div className="modal-body">
          {tab === 'profile' ? (
            <form className="stack-form" onSubmit={handleProfileSubmit} noValidate>
              <div className="avatar-editor">
                <UserAvatar
                  name={displayName || user.displayName}
                  avatarUrl={avatarUrl || null}
                  size="lg"
                />
                <div className="avatar-editor-actions">
                  <div className="avatar-btn-row">
                    <button
                      type="button"
                      className="btn-secondary btn-icon-inline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={14} strokeWidth={2} aria-hidden="true" />
                      <span>Upload photo</span>
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        className="btn-ghost-sm btn-icon-inline"
                        onClick={() => setAvatarUrl('')}
                      >
                        <Trash2 size={13} strokeWidth={2} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <span className="field-hint">
                    PNG, JPG or WebP — automatically cropped to 160×160.
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => void handleFileSelect(e)}
                  />
                </div>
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

              <label className="field">
                <span>Avatar URL (optional)</span>
                <input
                  type="url"
                  value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder={
                    avatarUrl.startsWith('data:')
                      ? 'Custom uploaded photo active'
                      : 'https://example.com/photo.png'
                  }
                />
              </label>

              {profileError && (
                <div className="alert-error" role="alert">
                  {profileError}
                </div>
              )}
              {profileSuccess && (
                <div className="alert-success" role="status">
                  {profileSuccess}
                </div>
              )}

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
                  Close
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={profileSaving || displayName.trim().length < 2}
                >
                  {profileSaving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : (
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
                  type="password"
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
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </label>

              {passwordError && (
                <div className="alert-error" role="alert">
                  {passwordError}
                </div>
              )}
              {passwordSuccess && (
                <div className="alert-success" role="status">
                  {passwordSuccess}
                </div>
              )}

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
                  Close
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={passwordSaving || !currentPassword || newPassword.length < 8}
                >
                  {passwordSaving ? 'Updating...' : 'Update password'}
                </button>
              </div>
            </form>
          )}
        </div>
      </Modal>
  );
}
