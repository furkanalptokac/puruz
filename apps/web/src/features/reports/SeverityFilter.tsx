import { useI18n } from '../../i18n';
import type { ReportSeverity } from '../../types/api';

const levels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

const dots = {
  LOW: 'border border-muted',
  MEDIUM: 'bg-muted',
  HIGH: 'bg-(--attention)',
  CRITICAL: 'bg-danger',
};

export function SeverityFilter({ value, onChange }: {
  value: ReportSeverity[];
  onChange: (levels: ReportSeverity[]) => void;
}) {
  const { messages } = useI18n();
  return (
    <div role="group" aria-label={messages.severityFilter} className="flex flex-wrap items-center gap-1.5">
      {levels.map(level => (
        <button key={level} type="button" aria-pressed={value.includes(level)}
          onClick={() => onChange(value.includes(level) ? value.filter(item => item !== level) : [...value, level])}
          className="inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-[12px] font-medium text-muted transition-colors hover:bg-subtle hover:text-content aria-pressed:border-(--accent-border) aria-pressed:bg-(--accent-soft) aria-pressed:text-action pointer-coarse:min-h-9">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${dots[level]}`} />
          {messages[level]}
        </button>
      ))}
    </div>
  );
}
