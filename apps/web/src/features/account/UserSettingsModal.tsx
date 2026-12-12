import { requestError, useRequestError } from '../../i18n/useRequestError';
import { Modal, ModalFooter, settingsBody } from '../../components/Modal';
import { ErrorAlert, Hint, Input, LanguageSelect } from '../../components/Fields';
import { Button } from '../../components/Button';
import { setLanguage, useI18n, type MessageKey } from '../../i18n';
import { useTheme } from '../theme/ThemeContext';
import { EmailChangeForm } from './EmailChangeForm';
import { useToast } from '../../components/Toast';
import { Camera, KeyRound, Languages, Mail, Undo2, User as UserIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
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
  { id: 'profile', label: 'profile', icon: UserIcon },
  { id: 'email', label: 'email', icon: Mail },
  { id: 'security', label: 'password', icon: KeyRound },
  { id: 'language', label: 'preferences', icon: Languages },
] as const;
type SettingsTab = typeof sections[number]['id'];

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

export function UserSettingsModal({
  open,
  user,
  onClose,
  onUserUpdated,
}: UserSettingsModalProps) {
  const { longDate, messages, preference } = useI18n();
  const notify = useToast();
  const { theme, setTheme } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const { error: profileError, setError: setProfileError } = useRequestError();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const { error: passwordError, setError: setPasswordError } = useRequestError();

  const [removedPhoto, setRemovedPhoto] = useState('');
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia('(width < 541px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(width < 541px)');
    const sync = () => setMobile(query.matches);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => { panelRef.current?.scrollTo(0, 0); }, [tab]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setTab('profile');
    setShowPassword(false);
    setDisplayName(user.displayName);
    setRemovedPhoto('');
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
      setProfileError('imageType');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError('imageSize');
      return;
    }

    try {
      setReadingPhoto(true);
      const dataUrl = await resizeImageToDataUrl(file);
      setRemovedPhoto('');
      setAvatarUrl(dataUrl);
    } catch (err) {
      setProfileError(err instanceof ImageError ? err.key : 'imageFailed');
    } finally {
      setReadingPhoto(false);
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
      notify('profileUpdated');
    } catch (err) {
      setProfileError(requestError(err, 'profileFailed'));
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('passwordMismatch');
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('passwordUpdated');
    } catch (err) {
      setPasswordError(requestError(err, 'passwordFailed'));
    } finally {
      setPasswordSaving(false);
    }
  }

  const busy = readingPhoto || profileSaving || passwordSaving;
  const profileChanged = displayName.trim() !== user.displayName || avatarUrl !== (user.avatarUrl ?? '');
  const section = sections.find((item) => item.id === tab)!;

  return (
    <Modal
      size="account"
      title={messages.accountSettings}
      busy={busy}
      closeLabel={messages.closeSettings}
      onDismiss={onClose}
    >
      <div className="grid min-h-0 grid-cols-[208px_minmax(0,1fr)] max-[701px]:grid-cols-[158px_minmax(0,1fr)] max-[541px]:grid-cols-1 max-[541px]:grid-rows-[auto_minmax(0,1fr)]">
        <div className="flex flex-col gap-1 overflow-y-auto border-r border-line bg-navigation px-3 py-5 max-[701px]:px-2 max-[701px]:py-3.5 max-[541px]:grid max-[541px]:grid-cols-4 max-[541px]:border-r-0 max-[541px]:border-b max-[541px]:p-2" role="tablist" aria-label={messages.settingsSections} aria-orientation={mobile ? 'horizontal' : 'vertical'}>
          {sections.map(({ id, label, icon: Icon }, index) => (
            <button
              className="flex cursor-pointer items-center gap-2.75 rounded-md bg-transparent px-2.5 py-3 text-left text-[14px] text-muted hover:text-content aria-selected:bg-surface aria-selected:font-semibold aria-selected:text-content aria-selected:shadow-(--shadow-card) aria-selected:[&_svg]:text-link max-[701px]:gap-1.5 max-[701px]:px-1.5 max-[701px]:py-2.5 max-[541px]:flex-col max-[541px]:justify-center max-[541px]:text-center max-[541px]:min-h-16 max-[541px]:px-0 max-[541px]:text-[12px]"
              key={id} id={`account-tab-${id}`} role="tab" type="button"
              disabled={busy} aria-selected={tab === id} aria-controls="account-panel" tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={(event) => {
                const targets: Record<string, number> = {
                  [mobile ? 'ArrowRight' : 'ArrowDown']: (index + 1) % sections.length,
                  [mobile ? 'ArrowLeft' : 'ArrowUp']: (index + sections.length - 1) % sections.length,
                  Home: 0, End: sections.length - 1,
                };
                const next = sections[targets[event.key]];
                if (!next) return;
                event.preventDefault();
                setTab(next.id);
                document.getElementById(`account-tab-${next.id}`)?.focus();
              }}>
              <Icon className="shrink-0" size={16} aria-hidden="true" />{messages[label]}
            </button>
          ))}
        </div>
        <div ref={panelRef} className={settingsBody} role="tabpanel" id="account-panel" aria-labelledby={`account-tab-${tab}`}>
          <h3 className="m-0 mb-5 text-[20px] tracking-[-.035em] max-[541px]:sr-only">{messages[section.label]}</h3>
          {tab === 'profile' ? (
            <form className="flex flex-col gap-5" onSubmit={handleProfileSubmit} noValidate>
              <div className="flex items-center gap-4 max-[701px]:gap-3">
                <UserAvatar name={displayName || user.displayName} avatarUrl={avatarUrl || null} size="lg" />
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    <Button small variant="secondary" disabled={busy} aria-describedby="photo-formats"
                      onClick={() => fileInputRef.current?.click()}>
                      <Camera size={15} aria-hidden="true" />
                      {avatarUrl ? messages.changePhoto : messages.choosePhoto}
                    </Button>
                    {(avatarUrl || removedPhoto) && (
                      <Button small variant={avatarUrl ? 'quietDanger' : 'ghost'} disabled={busy}
                        aria-label={avatarUrl ? messages.removePhoto : messages.undo}
                        onClick={() => {
                          setRemovedPhoto(avatarUrl);
                          setAvatarUrl(removedPhoto);
                          setProfileError(null);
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

              <Input
                label={messages.displayName}
                settings
                type="text"
                disabled={profileSaving}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                minLength={2}
                maxLength={120}
                required
              />

              <dl className="m-0 grid gap-3.5 text-[14px] [&_dt]:text-muted [&_dd]:m-0 [&_dd]:wrap-anywhere">
                <div className="grid grid-cols-[124px_1fr] gap-1.5 max-[701px]:grid-cols-1"><dt>{messages.signInEmail}</dt><dd>{user.email}</dd></div>
                <div className="grid grid-cols-[124px_1fr] gap-1.5 max-[701px]:grid-cols-1"><dt>{messages.memberSince}</dt><dd>{longDate.format(new Date(user.createdAt))}</dd></div>
              </dl>
              {profileError && <ErrorAlert>{profileError}</ErrorAlert>}

              <ModalFooter settings>
                <Button
                  type="submit"
                  disabled={busy || !profileChanged || displayName.trim().length < 2}
                >
                  {profileSaving ? messages.saving : messages.saveChanges}
                </Button>
              </ModalFooter>
            </form>
          ) : tab === 'security' ? (
            <form className="flex flex-col gap-5" onSubmit={handlePasswordSubmit} noValidate>
              <Input
                label={messages.currentPassword}
                settings
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <Input
                label={messages.newPassword}
                settings
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={messages.passwordHint}
                autoComplete="new-password"
                minLength={8}
                required
              />

              <Input
                label={messages.repeatPassword}
                settings
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />

              <label className="flex cursor-pointer items-center gap-2 text-[14px] accent-link">
                <input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
                {messages.showPasswords}
              </label>
              {passwordError && <ErrorAlert>{passwordError}</ErrorAlert>}

              <ModalFooter settings>
                <Button
                  type="submit"
                  disabled={passwordSaving || !currentPassword || newPassword.length < 8}
                >
                  {passwordSaving ? messages.updating : messages.updatePassword}
                </Button>
              </ModalFooter>
            </form>
          ) : tab === 'language' ? (
            <div className="grid gap-6">
              <div className="border-b border-line pb-5">
                <LanguageSelect
                  name="language"
                  label={messages.dashboardLanguage}
                  hint={messages.languageHint}
                  autoLabel={messages.browserLanguage}
                  value={preference}
                  onChange={setLanguage}
                />
              </div>
              <fieldset className="m-0 grid min-w-0 grid-cols-2 gap-4 p-0 max-[541px]:gap-3">
                <legend className="mb-3.5 p-0 text-[14px] font-semibold">{messages.dashboardTheme}</legend>
                {(['light', 'dark'] as const).map((mode) => (
                  <label className="group cursor-pointer" key={mode}>
                    <span className="theme-preview mb-2.5 flex h-24 flex-col gap-[10%] rounded-[7px] border border-line bg-[linear-gradient(var(--surface)_18%,transparent_18%),linear-gradient(to_right,var(--nav-surface)_25%,var(--bg)_25%)] pt-8 pr-[10%] pb-4 pl-[35%] group-has-checked:outline-2 group-has-checked:outline-offset-2 group-has-checked:outline-link" data-theme={mode} aria-hidden="true">
                      <span className="h-[12%] w-3/5 rounded-xs bg-muted" />
                      <span className="h-[12%] rounded-xs bg-line" />
                      <span className="h-[12%] rounded-xs bg-line" />
                    </span>
                    <span className="flex cursor-pointer items-center gap-2 text-[14px] accent-link">
                      <input type="radio" name="theme" checked={theme === mode} onChange={() => setTheme(mode)} />
                      {mode === 'light' ? messages.light : messages.dark}
                    </span>
                  </label>
                ))}
              </fieldset>
              <Hint>{messages.themeHint}</Hint>
            </div>
          ) : null}
          <div hidden={tab !== 'email'}>
            <EmailChangeForm key={user.id} userId={user.id} currentEmail={user.email} />
          </div>
        </div>
      </div>
    </Modal>
  );
}
