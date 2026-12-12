import { useI18n } from '../../i18n';
import type { ReportSeverity, ReportStatus } from '../../types/api';

const severityStyles: Record<ReportSeverity, string> = {
  LOW: 'font-medium text-muted',
  MEDIUM: 'font-medium text-muted',
  HIGH: 'font-medium text-(--attention)',
  CRITICAL: 'font-semibold text-danger',
};

const statusStyles: Record<ReportStatus, string> = {
  OPEN: 'border-link',
  IN_PROGRESS: 'text-(--attention) bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)]',
  RESOLVED: 'border-(--success) bg-(--success)',
  CLOSED: 'bg-muted',
};

export function SeverityBadge({ severity, showPriority }: { severity: ReportSeverity; showPriority?: boolean }) {
  const { messages } = useI18n();
  return (
    <span className={`shrink-0 text-[12px] ${severityStyles[severity]}`}>
      {messages[severity]}{showPriority && ` ${messages.priority}`}
    </span>
  );
}

export function StatusBadge({ status }: { status: ReportStatus }) {
  const { messages } = useI18n();
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted">
      <span aria-hidden="true" className={`size-2 rounded-full border-[1.5px] ${statusStyles[status]}`} />
      {messages[status]}
    </span>
  );
}
