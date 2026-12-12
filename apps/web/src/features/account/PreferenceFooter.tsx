import { CheckCircle2 } from 'lucide-react';
import { useI18n } from '../../i18n';

export function PreferenceFooter() {
  const { messages } = useI18n();
  return (
    <div className="flex items-center gap-2 border-t border-line px-6 py-4 text-[13px] text-muted max-[881px]:px-4 [@media(height<610px)]:py-3">
      <CheckCircle2 size={16} className="shrink-0 text-(--success)" aria-hidden="true" />
      {messages.preferenceHint}
    </div>
  );
}
