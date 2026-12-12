import { ErrorAlert, Select } from '../../components/Fields';
import { Button, IconButton } from '../../components/Button';
import { SeverityBadge, StatusBadge } from './ReportBadges';
import { dateTime, messages, number, reportCount, shortDate } from '../../i18n';
import { useToast } from '../../components/Toast';
import {
  type LucideIcon,
  ArrowLeft,
  Clock,
  Code2,
  Globe,
  Inbox,
  Mail,
  Monitor,
  RefreshCw,
  Settings,
  Trash2,
} from 'lucide-react';
import { type ReactNode, useEffect, useReducer, useState } from 'react';
import { deleteReport, listProjectReports, updateReportStatus } from '../../api/reports';
import { ConfirmModal } from '../../components/ConfirmModal';
import type {
  BugReportResponse,
  PageResponse,
  ProjectResponse,
  ReportStatus,
} from '../../types/api';
import { EmbedCodeModal } from '../projects/EmbedCodeModal';
import { ProjectSettingsModal } from '../projects/ProjectSettingsModal';

interface ReportBoardProps {
  project: ProjectResponse;
  onProjectUpdated: (project: ProjectResponse) => void;
  onProjectDeleted: (projectId: string) => void;
}

const STATUS_OPTIONS: ReportStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const FILTER_TABS = ['ALL', ...STATUS_OPTIONS] as const;

function ReportFact({ icon: Icon, label, children }: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="py-1">
      <dt className="mb-1.25 flex items-center gap-1.25 text-[11px] font-semibold tracking-[.04em] text-muted uppercase">
        <Icon size={12} aria-hidden="true" />
        {label}
      </dt>
      <dd className="m-0 wrap-anywhere text-[13px] text-content">{children}</dd>
    </div>
  );
}

export function ReportBoard({
  project,
  onProjectUpdated,
  onProjectDeleted,
}: ReportBoardProps) {
  const notify = useToast();
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<BugReportResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [pendingDeleteReport, setPendingDeleteReport] = useState<BugReportResponse | null>(null);

  const [refreshVersion, refreshReports] = useReducer((version: number) => version + 1, 0);

  function changeFilter(next: ReportStatus | 'ALL') {
    if (next === statusFilter) return;
    setStatusFilter(next);
    setPage(0);
    setSelectedReportId(null);
  }

  useEffect(() => {
    let active = true;

    async function loadReports() {
      setLoading(true);
      setError(null);
      setData(null);
      try {
        const response = await listProjectReports({
          projectId: project.id,
          status: statusFilter,
          page,
          size: 20,
        });
        if (!active) return;

        // Deleting or reclassifying the last report can remove the current page.
        const lastPage = Math.max(0, response.totalPages - 1);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setData(response);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : messages.reportsFailed);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadReports();
    return () => { active = false; };
  }, [project.id, statusFilter, page, refreshVersion]);

  async function handleStatusChange(reportId: string, nextStatus: ReportStatus) {
    setBusyReportId(reportId);
    setError(null);
    try {
      const updated = await updateReportStatus(project.id, reportId, nextStatus);
      notify(messages.marked(messages[updated.status]));
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) => (item.id === reportId ? updated : item)),
            }
          : prev
      );
      if (statusFilter !== 'ALL' && updated.status !== statusFilter) {
        refreshReports();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : messages.statusFailed);
    } finally {
      setBusyReportId(null);
    }
  }

  async function handleConfirmDeleteReport() {
    if (!pendingDeleteReport) return;
    const reportId = pendingDeleteReport.id;
    setBusyReportId(reportId);
    setError(null);
    try {
      await deleteReport(project.id, reportId);
      notify(messages.reportDeleted);
      setPendingDeleteReport(null);
      if (selectedReportId === reportId) {
        setSelectedReportId(null);
      }
      refreshReports();
    } catch (err) {
      setPendingDeleteReport(null);
      setError(err instanceof Error ? err.message : messages.deleteReportFailed);
    } finally {
      setBusyReportId(null);
    }
  }

  const selectedReport =
    data?.items.find((item) => item.id === selectedReportId) ?? data?.items[0] ?? null;

  return (
    <section className="mx-auto flex max-w-[1280px] flex-col gap-4.5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="m-0 min-w-0 wrap-anywhere text-[clamp(24px,2vw,30px)] tracking-[-.035em]">{project.name}</h1>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setEmbedModalOpen(true)}
            aria-label={messages.install}
            title={messages.installTitle}
          >
            <Code2 size={16} strokeWidth={2} /> {messages.install}
          </Button>
          <IconButton
            onClick={() => setSettingsModalOpen(true)}
            aria-label={messages.projectSettings}
            title={messages.projectSettings}
          >
            <Settings size={16} strokeWidth={2} />
          </IconButton>
        </div>
      </header>

      <dl className="m-0 flex flex-wrap gap-x-8 gap-y-3 border-y border-line py-3.5 max-[481px]:gap-x-6 [&_div]:grid [&_div]:min-w-0 [&_div]:gap-1 [&_dt]:text-[12px] [&_dt]:text-muted [&_dd]:m-0 [&_dd]:wrap-anywhere [&_dd]:text-[13px]">
        <div>
          <dt>{messages.origins}</dt>
          <dd>{project.allowedOrigins?.trim() || messages.anyOrigin}</dd>
        </div>
        <div>
          <dt>{messages.created}</dt>
          <dd><time dateTime={project.createdAt}>{shortDate.format(new Date(project.createdAt))}</time></dd>
        </div>
      </dl>

      <div className="flex items-center justify-between">
        <h2 className="m-0 text-[19px] tracking-[-.025em]">{messages.inbox}</h2>
        <IconButton
          onClick={refreshReports}
          disabled={loading}
          aria-label={messages.refresh}
          title={messages.refresh}
        >
          <RefreshCw size={15} strokeWidth={2} className={loading ? 'animate-spin [animation-duration:750ms]' : undefined} />
        </IconButton>
      </div>
      <div className="flex flex-wrap items-center gap-1 border-b border-line max-[801px]:flex-nowrap max-[801px]:overflow-x-auto" role="tablist" aria-label={messages.filter}>
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab}
            className="shrink-0 cursor-pointer border-b-2 border-transparent bg-transparent p-3 text-[13px] font-medium text-muted transition-colors hover:text-content focus-visible:-outline-offset-3 aria-selected:border-action aria-selected:font-semibold aria-selected:text-content max-[801px]:px-2.25"
            onClick={() => changeFilter(tab)}
          >
            {messages[tab]}
          </button>
        ))}
        {data && (
          <span className="ml-auto text-[12px] font-medium text-muted max-[801px]:hidden">
            {reportCount(data.totalElements)}
          </span>
        )}
      </div>

      {error && <ErrorAlert>{error}</ErrorAlert>}

      {loading && <div className="rounded-[14px] border border-dashed border-line bg-surface px-6 py-10 text-center text-muted">{messages.loadingReports}</div>}

      {!loading && data && data.items.length === 0 && (
        <div className="rounded-[14px] border border-line bg-surface px-6 py-[clamp(48px,10vh,112px)] text-center text-muted">
          <div className="mx-auto mb-3.5 grid size-12 place-items-center rounded-[14px] border border-(--accent-border) bg-(--accent-soft) text-action" aria-hidden="true">
            <Inbox size={22} strokeWidth={1.8} />
          </div>
          <h3 className="m-0 mb-2 text-content">{statusFilter === 'ALL' ? messages.ready : messages.noMatches}</h3>
          <p className="mx-auto my-0 max-w-[440px] text-[14px] leading-[1.55]">
            {statusFilter === 'ALL' ? messages.readyHint : messages.filterHint}
          </p>
          <Button
            className="mt-3.5"
            onClick={() => statusFilter === 'ALL' ? setEmbedModalOpen(true) : changeFilter('ALL')}
          >
            <Code2 size={15} strokeWidth={2} aria-hidden="true" />
            <span>{statusFilter === 'ALL' ? messages.getSnippet : messages.allReports}</span>
          </Button>
        </div>
      )}

      {!loading && data && data.items.length > 0 && (
        <div data-reading={selectedReportId && selectedReport?.id === selectedReportId ? '' : undefined}
          className="group grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.25fr)] items-start rounded-xl border border-line bg-surface max-[801px]:block">
          <div className="flex flex-col overflow-hidden rounded-l-xl border-e border-line max-[801px]:rounded-xl max-[801px]:border-0 max-[801px]:group-data-reading:hidden">
            {data.items.map((report) => {
              const isSelected = selectedReport?.id === report.id;
              return (
                <button
                  key={report.id}
                  type="button"
                  aria-current={isSelected || undefined}
                  className="flex w-full cursor-pointer flex-col gap-2 border-b border-line bg-surface p-4.5 text-left wrap-anywhere transition-colors hover:bg-subtle focus-visible:-outline-offset-3 aria-current:bg-subtle aria-current:shadow-[inset_2px_0_var(--link)]"
                  onClick={() => setSelectedReportId(report.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[14px] font-semibold text-content">{report.title}</span>
                    <SeverityBadge severity={report.severity} />
                  </div>
                  <div className="flex items-center justify-between text-[12px] text-muted">
                    <StatusBadge status={report.status} />
                    <time dateTime={report.createdAt}>{shortDate.format(new Date(report.createdAt))}</time>
                  </div>
                </button>
              );
            })}

            {data.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                <Button
                  variant="secondary" small
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  {messages.previous}
                </Button>
                <span className="text-[13px] text-muted">
                  {messages.page(number.format(data.page + 1), number.format(data.totalPages))}
                </span>
                <Button
                  variant="secondary" small
                  disabled={page + 1 >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {messages.next}
                </Button>
              </div>
            )}
          </div>

          {selectedReport && (
            <article className="sticky top-5 wrap-anywhere rounded-[14px] bg-surface p-[clamp(18px,2.4vw,36px)] max-[801px]:static max-[801px]:hidden max-[801px]:group-data-reading:block">
              <Button variant="secondary" className="mb-5 min-[801px]:hidden" onClick={() => setSelectedReportId(null)}><ArrowLeft size={14} /> {messages.reports}</Button>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={selectedReport.severity} showPriority />
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex">
                    <span className="sr-only">{messages.status}</span>
                    <Select compact
                      aria-label={messages.updateStatus}
                      value={selectedReport.status}
                      disabled={busyReportId === selectedReport.id}
                      onChange={(e) =>
                        void handleStatusChange(selectedReport.id, e.target.value as ReportStatus)
                      }
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {messages[option]}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <IconButton
                    danger
                    disabled={busyReportId === selectedReport.id}
                    onClick={() => setPendingDeleteReport(selectedReport)}
                    aria-label={messages.deleteReport}
                    title={messages.deleteReport}
                  >
                    <Trash2 size={15} strokeWidth={2} />
                  </IconButton>
                </div>
              </div>

              <h3 className="m-0 mb-2.5 text-[19px] tracking-[-.015em]">{selectedReport.title}</h3>
              <p className="m-0 mb-5.5 text-[14px] leading-[1.65] whitespace-pre-wrap text-content">{selectedReport.description}</p>

              <dl className="m-0 grid grid-cols-2 gap-3 border-t border-line pt-4 max-[1051px]:grid-cols-1">
                <ReportFact icon={Globe} label={messages.url}>
                  {selectedReport.pageUrl ? (
                    <a
                      href={selectedReport.pageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-link underline underline-offset-3"
                    >
                      {selectedReport.pageUrl}
                    </a>
                  ) : (
                    '—'
                  )}
                </ReportFact>
                <ReportFact icon={Mail} label={messages.reporter}>
                  {selectedReport.reporterEmail ?? messages.anonymous}
                </ReportFact>
                <ReportFact icon={Clock} label={messages.submitted}>
                  {dateTime.format(new Date(selectedReport.createdAt))}
                </ReportFact>
                <ReportFact icon={Monitor} label={messages.userAgent}>
                  <span className="font-mono text-[11px] leading-[1.45]">{selectedReport.userAgent ?? '—'}</span>
                </ReportFact>
              </dl>
            </article>
          )}
        </div>
      )}

      <EmbedCodeModal
        open={embedModalOpen}
        project={project}
        onClose={() => setEmbedModalOpen(false)}
      />

      <ProjectSettingsModal
        open={settingsModalOpen}
        project={project}
        onClose={() => setSettingsModalOpen(false)}
        onProjectUpdated={onProjectUpdated}
        onProjectDeleted={onProjectDeleted}
      />

      <ConfirmModal
        open={pendingDeleteReport !== null}
        title={messages.deleteReportTitle}
        description={
          pendingDeleteReport
            ? messages.deleteReportHint(pendingDeleteReport.title)
            : ''
        }
        confirmLabel={messages.deleteReport}
        tone="danger"
        busy={pendingDeleteReport !== null && busyReportId === pendingDeleteReport.id}
        onConfirm={handleConfirmDeleteReport}
        onCancel={() => setPendingDeleteReport(null)}
      />
    </section>
  );
}
