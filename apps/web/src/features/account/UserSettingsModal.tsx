import { CalendarClock, KeyRound, Languages, Mail, Settings2, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Modal } from '../../components/Modal';
import { useI18n } from '../../i18n';
import type { UserResponse } from '../../types/api';
import { DateTimeSettings } from './DateTimeSettings';
import { EmailChangeForm } from './EmailChangeForm';
import { PasswordSettings } from './PasswordSettings';
import { Preferences } from './Preferences';
import { ProfileSettings } from './ProfileSettings';

interface UserSettingsModalProps {
  user: UserResponse;
  onClose: () => void;
  onUserUpdated: (user: UserResponse) => void;
}

const sections = [
  { id: 'profile', label: 'profile', icon: UserRound },
  { id: 'email', label: 'email', icon: Mail },
  { id: 'security', label: 'password', icon: KeyRound },
  { id: 'language', label: 'preferences', icon: Languages },
  { id: 'date-time', label: 'dateAndTime', icon: CalendarClock },
] as const;
type SettingsTab = typeof sections[number]['id'];

export function UserSettingsModal({ user, onClose, onUserUpdated }: UserSettingsModalProps) {
  const { messages } = useI18n();
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [busy, setBusy] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia('(width < 641px)').matches);

  useEffect(() => {
    const query = window.matchMedia('(width < 641px)');
    const sync = () => setMobile(query.matches);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const tabStyle = mobile
    ? 'min-h-16 flex-col gap-1.5 border-b-2 px-0 pt-2.5 text-center text-[12px] leading-tight text-balance max-[361px]:text-[11px] aria-selected:border-link'
    : 'min-h-11 gap-2.5 rounded-lg border px-3 text-left text-[13px] aria-selected:border-line aria-selected:bg-surface aria-selected:shadow-(--shadow-card) max-[741px]:gap-2 max-[741px]:px-2';

  function selectTab(id: SettingsTab) {
    setTab(id);
    document.getElementById(`account-tab-${id}`)?.focus();
  }

  return (
    <Modal size="account" title={messages.accountSettings} icon={<Settings2 size={18} />}
      busy={busy} closeLabel={messages.closeSettings} onDismiss={onClose}>
      <div className="grid min-h-0 grid-cols-[208px_minmax(0,1fr)] max-[741px]:grid-cols-[178px_minmax(0,1fr)] max-[641px]:grid-cols-1 max-[641px]:grid-rows-[auto_minmax(0,1fr)]">
        <div role="tablist" aria-label={messages.settingsSections} aria-orientation={mobile ? 'horizontal' : 'vertical'}
          className={mobile
            ? 'grid grid-cols-[0.8fr_0.85fr_1fr_1.25fr_1.2fr] gap-0.5 border-b border-line px-1'
            : 'flex min-h-0 flex-col gap-1 overflow-y-auto border-r border-line bg-canvas px-3 py-5 max-[741px]:px-2'}>
          {sections.map(({ id, label, icon: Icon }, index) => (
            <button key={id} id={`account-tab-${id}`} role="tab" type="button"
              disabled={busy} aria-selected={tab === id} aria-controls={`account-panel-${id}`} tabIndex={tab === id ? 0 : -1}
              className={`flex shrink-0 cursor-pointer items-center border-transparent bg-transparent font-medium text-muted hover:text-content focus-visible:-outline-offset-2 aria-selected:font-semibold aria-selected:text-link ${tabStyle}`}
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
                selectTab(next.id);
              }}>
              <Icon className="shrink-0" size={16} aria-hidden="true" />
              {messages[label]}
            </button>
          ))}
        </div>
        <div id="account-panel-profile" role="tabpanel" aria-labelledby="account-tab-profile" hidden={tab !== 'profile'} className="min-h-0 min-w-0">
          <ProfileSettings user={user} onUserUpdated={onUserUpdated} onEditEmail={() => selectTab('email')} setBusy={setBusy} />
        </div>
        <div id="account-panel-email" role="tabpanel" aria-labelledby="account-tab-email" hidden={tab !== 'email'} className="min-h-0 min-w-0">
          <EmailChangeForm userId={user.id} currentEmail={user.email} active={tab === 'email'} busy={busy} setBusy={setBusy} />
        </div>
        <div id="account-panel-security" role="tabpanel" aria-labelledby="account-tab-security" hidden={tab !== 'security'} className="min-h-0 min-w-0">
          <PasswordSettings active={tab === 'security'} busy={busy} setBusy={setBusy} />
        </div>
        <div id="account-panel-language" role="tabpanel" aria-labelledby="account-tab-language" hidden={tab !== 'language'} className="min-h-0 min-w-0">
          <Preferences />
        </div>
        <div id="account-panel-date-time" role="tabpanel" aria-labelledby="account-tab-date-time" hidden={tab !== 'date-time'} className="min-h-0 min-w-0">
          <DateTimeSettings />
        </div>
      </div>
    </Modal>
  );
}
