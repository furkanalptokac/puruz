import { CalendarDays, Camera, ChevronRight, Mail, Undo2 } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { updateProfile } from '../../api/users';
import { Button } from '../../components/Button';
import { Input, Hint } from '../../components/Fields';
import { settingsBody, SettingsFooter, settingsForm } from '../../components/Settings';
import { useToast } from '../../components/Toast';
import { UserAvatar } from '../../components/UserAvatar';
import { useI18n, type MessageKey } from '../../i18n';
import { requestError, useRequestError } from '../../i18n/useRequestError';
import type { UserResponse } from '../../types/api';

class ImageError extends Error {
  constructor(readonly key: MessageKey) {
    super(key);
  }
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new ImageError('readFailed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new ImageError('invalidImage'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new ImageError('canvasUnavailable'));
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


interface ProfileSettingsProps {
  user: UserResponse;
  onUserUpdated: (user: UserResponse) => void;
  onEditEmail: () => void;
  setBusy: (busy: boolean) => void;
}

export function ProfileSettings({ user, onUserUpdated, onEditEmail, setBusy }: ProfileSettingsProps) {
  const { messages, formatDate } = useI18n();
  const notify = useToast();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [removedPhoto, setRemovedPhoto] = useState('');
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const { error, setError } = useRequestError();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const busy = readingPhoto || saving;
  const avatarChanged = avatarUrl !== (user.avatarUrl ?? '');
  const changed = displayName.trim() !== user.displayName || avatarChanged;

  function discard() {
    setDisplayName(user.displayName);
    setAvatarUrl(user.avatarUrl ?? '');
    setRemovedPhoto('');
    setError(null);
  }

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('imageType');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('imageSize');
      return;
    }

    try {
      setReadingPhoto(true);
      setBusy(true);
      const dataUrl = await resizeImageToDataUrl(file);
      setRemovedPhoto('');
      setAvatarUrl(dataUrl);
    } catch (err) {
      setError(err instanceof ImageError ? err.key : 'imageFailed');
    } finally {
      setReadingPhoto(false);
      setBusy(false);
    }
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !changed || displayName.trim().length < 2) return;
    setSaving(true);
    setBusy(true);
    setError(null);

    try {
      const updated = await updateProfile({
        displayName: displayName.trim(),
        ...(avatarChanged ? { avatarUrl: avatarUrl.trim() || null } : { keepAvatar: true }),
      });
      setDisplayName(updated.displayName);
      setAvatarUrl(updated.avatarUrl ?? '');
      setRemovedPhoto('');
      onUserUpdated(updated);
      notify('profileUpdated');
    } catch (err) {
      setError(requestError(err, 'profileFailed'));
    } finally {
      setSaving(false);
      setBusy(false);
    }
  }

  return (
    <form className={settingsForm} onSubmit={handleProfileSubmit} noValidate>
      <div className={settingsBody}>
        <div className="relative flex items-center gap-5 overflow-hidden rounded-xl border border-line bg-canvas p-5 max-[721px]:gap-3 max-[721px]:p-3.5">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 w-2/5 bg-[radial-gradient(var(--border)_0.9px,transparent_0.9px)] mask-l-from-0% [background-size:14px_14px]" />
          <UserAvatar name={displayName.trim() || user.displayName} avatarUrl={avatarUrl || null} size="lg" />
          <div className="relative flex min-w-0 flex-1 flex-col gap-2">
            <h3 className="m-0 truncate text-[18px] font-semibold tracking-tight" dir="auto">
              {displayName.trim() || user.displayName}
            </h3>
            <div className="flex flex-wrap items-center gap-1">
              <Button small variant="secondary" disabled={busy} aria-describedby="photo-formats"
                aria-label={avatarUrl ? messages.changePhoto : messages.choosePhoto}
                title={avatarUrl ? messages.changePhoto : messages.choosePhoto}
                onClick={() => fileInputRef.current?.click()}>
                <Camera size={15} aria-hidden="true" />
                <span className={avatarUrl || removedPhoto ? 'max-[371px]:sr-only' : ''}>
                  {avatarUrl ? messages.changePhoto : messages.choosePhoto}
                </span>
              </Button>
              {(avatarUrl || removedPhoto) && (
                <Button small variant={avatarUrl ? 'quietDanger' : 'ghost'} disabled={busy}
                  aria-label={avatarUrl ? messages.removePhoto : messages.undo}
                  onClick={() => {
                    setRemovedPhoto(avatarUrl);
                    setAvatarUrl(removedPhoto);
                    setError(null);
                  }}>
                  {!avatarUrl && <Undo2 size={14} aria-hidden="true" />}
                  {avatarUrl ? messages.removeAction : messages.undo}
                </Button>
              )}
            </div>
            <Hint id="photo-formats">{messages.photoFormats}</Hint>
          </div>
          <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden
            onChange={(event) => void handleFileSelect(event)} />
        </div>

        <Input label={messages.displayName} name="displayName" settings autoComplete="name" disabled={busy}
          value={displayName} onChange={(event) => setDisplayName(event.target.value)}
          minLength={2} maxLength={120} required />

        <div className="grid gap-1 border-t border-line pt-3 text-[13px]">
          <button type="button" disabled={busy} onClick={onEditEmail}
            className="group -mx-2 flex cursor-pointer items-center gap-3 rounded-lg bg-transparent px-2 py-2.5 text-left text-[13px] text-content hover:bg-canvas">
            <Mail size={16} className="shrink-0 text-muted" aria-hidden="true" />
            <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="text-muted">{messages.signInEmail}</span>
              <span className="font-medium wrap-anywhere">{user.email}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-muted group-hover:text-link" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-3 py-2.5 pr-7">
            <CalendarDays size={16} className="shrink-0 text-muted" aria-hidden="true" />
            <div className="flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="text-muted">{messages.memberSince}</span>
              <time className="font-medium" dateTime={user.createdAt}>{formatDate(new Date(user.createdAt))}</time>
            </div>
          </div>
        </div>
      </div>
      <SettingsFooter error={error}>
        {changed && <Button variant="ghost" disabled={busy} onClick={discard}>{messages.restoreSaved}</Button>}
        <Button type="submit" disabled={busy || !changed || displayName.trim().length < 2}>
          {saving ? messages.saving : messages.saveChanges}
        </Button>
      </SettingsFooter>
    </form>
  );
}
