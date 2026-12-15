import { cleanPageUrl } from '../../../../../packages/widget/src/diagnostics';
import { ShortcutHelp } from './ShortcutHelp';
import { adjacentReport, inboxCommand } from './shortcuts';
import { ReportActivity } from './ReportActivity';
import { ReportRecording } from './ReportRecording';
import { ReportScreenshot } from './ReportScreenshot';
import { TechnicalDetails } from './ReportTechnicalDetails';
import { useReportDetails } from './useReportDetails';
import { requestError, useRequestError } from '../../i18n/useRequestError';
import { ErrorAlert, Select } from '../../components/Fields';
import { Button, IconButton } from '../../components/Button';
import { SeverityFilter } from './SeverityFilter';
import { SeverityBadge, StatusBadge } from './ReportBadges';
import { useI18n } from '../../i18n';
import { useToast } from '../../components/Toast';
import {
  type LucideIcon,
  ArrowLeft,
  Clock,
  Code2,
  Globe,
  Inbox,
  Keyboard,
  LoaderCircle,
  Mail,
  RefreshCw,
  FilterX,
  Search,
  X,
  Settings,
  Trash2,
} from 'lucide-react';
import { type ReactNode, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { deleteReport, listProjectReports, updateReportStatus } from '../../api/reports';
import { ConfirmModal } from '../../components/ConfirmModal';
import type {
  BugReportResponse,
  PageResponse,
  ProjectResponse,
  ReportSeverity,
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
  const { formatDate, formatDateTime, formatInboxDate, messages, number, reportCount } = useI18n();
  const notify = useToast();
  const [drafts] = useState(() => new Map<string, string>());
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('ALL');
  const [helpOpen, setHelpOpen] = useState(false);
  const searchField = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<ReportSeverity[]>([]);
  const filtered = severity.length > 0 || statusFilter !== 'ALL' || Boolean(query);
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<BugReportResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const { error, setError } = useRequestError();
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'general' | 'widget' | null>(null);
  const [pendingDeleteReport, setPendingDeleteReport] = useState<BugReportResponse | null>(null);

  const [refreshVersion, refreshReports] = useReducer((version: number) => version + 1, 0);

  useEffect(() => {
    if (input.trim() === query) return;
    const timer = window.setTimeout(() => {
      setQuery(input.trim());
      setPage(0);
      setSelectedReportId(null);
    }, input.trim() ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [input, query]);

  function clearFilters() {
    setInput('');
    setQuery('');
    setStatusFilter('ALL');
    setSeverity([]);
    setPage(0);
    setSelectedReportId(null);
  }

  function changeFilter(next: ReportStatus | 'ALL') {
    if (next === statusFilter) return;
    setStatusFilter(next);
    setPage(0);
    setSelectedReportId(null);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadReports() {
      setLoading(true);
      setError(null);
      try {
        const response = await listProjectReports({
          projectId: project.id,
          status: statusFilter,
          severity, query, signal,
          page,
          size: 20,
        });
        if (signal.aborted) return;

        // Deleting or reclassifying the last report can remove the current page.
        const lastPage = Math.max(0, response.totalPages - 1);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setData(response);
      } catch (err) {
        if (!signal.aborted) {
          setData(null);
          setError(requestError(err, 'reportsFailed'));
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    void loadReports();
    return () => controller.abort();
  }, [project.id, statusFilter, severity, query, page, refreshVersion]);

  async function handleStatusChange(reportId: string, nextStatus: ReportStatus) {
    setBusyReportId(reportId);
    setError(null);
    try {
      const updated = await updateReportStatus(project.id, reportId, nextStatus);
      notify((text) => text.marked(text[updated.status]));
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
      setError(requestError(err, 'statusFailed'));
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
      drafts.delete(reportId);
      notify('reportDeleted');
      setPendingDeleteReport(null);
      if (selectedReportId === reportId) {
        setSelectedReportId(null);
      }
      refreshReports();
    } catch (err) {
      setPendingDeleteReport(null);
      setError(requestError(err, 'deleteReportFailed'));
    } finally {
      setBusyReportId(null);
    }
  }

  const detail = useReportDetails(data?.items, selectedReportId);
  const selectedReport = detail.report;
  const panel = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [page, query, severity, statusFilter]);
  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [selectedReport?.id]);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target;
      const editing = target instanceof HTMLElement && (target.isContentEditable ||
        Boolean(target.closest('input, textarea, select, video, audio, [role="textbox"]')));
      const command = inboxCommand(event, editing, Boolean(document.querySelector('dialog[open]')));
      if (!command) return;
      const mobile = window.matchMedia('(max-width: 800px)').matches;
      if (command === 'search') {
        searchField.current?.focus();
        searchField.current?.select();
      } else if (command === 'help') {
        setHelpOpen(true);
      } else if (command === 'back') {
        if (!mobile || !selectedReportId) return;
        setSelectedReportId(null);
      } else if (loading || !data?.items.length) {
        return;
      } else if (command === 'comment') {
        if (detail.switching || (mobile && !selectedReportId)) return;
        panel.current?.querySelector('textarea')?.focus();
      } else {
        const id = adjacentReport(data.items.map(report => report.id), selectedReportId, command);
        if (!id) return;
        setSelectedReportId(id);
        if (!mobile) {
          const button = list.current?.querySelector<HTMLButtonElement>(`[data-report="${id}"]`);
          button?.focus({ preventScroll: true });
          button?.scrollIntoView({ block: 'nearest' });
        }
      }
      event.preventDefault();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [data, selectedReportId, loading, detail.switching]);

  const pageUrl = cleanPageUrl(selectedReport?.pageUrl);

  return (
    <section className="mx-auto flex max-w-[1280px] flex-col gap-4 min-[801px]:h-full">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="m-0 wrap-anywhere text-[clamp(22px,2vw,28px)] tracking-[-.035em] max-[801px]:sr-only">{project.name}</h1>
          <div className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted max-[801px]:mt-0">
            <Globe size={14} className="shrink-0" aria-hidden="true" />
            <span className="sr-only">{messages.origins}</span>
            <span className="truncate" title={project.allowedOrigins || messages.anyOrigin}>
              {project.allowedOrigins?.trim() || messages.anyOrigin}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setEmbedModalOpen(true)}
            aria-label={messages.install}
            title={messages.install}
          >
            <Code2 size={16} strokeWidth={2} /> {messages.install}
          </Button>
          <IconButton
            onClick={() => setSettingsTab('general')}
            aria-label={messages.projectSettings}
            title={messages.projectSettings}
          >
            <Settings size={16} strokeWidth={2} />
          </IconButton>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <div className="mr-auto flex min-w-0 flex-wrap items-baseline gap-x-2 max-[371px]:flex-col">
          <h2 className="m-0 text-[18px] tracking-[-.025em]">{messages.inbox}</h2>
          <span aria-live="polite" className="text-[12px] text-muted">
            {data && reportCount(data.totalElements)}
          </span>
        </div>
        <div className="flex h-9 min-w-0 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-muted focus-within:border-link max-[981px]:order-last max-[981px]:w-full">
          <Search size={15} aria-hidden="true" />
          <input
            ref={searchField}
            aria-keyshortcuts="/"
            onKeyDown={event => {
              if (event.key === 'Escape' && !event.nativeEvent.isComposing) event.currentTarget.blur();
            }}
            aria-label={messages.searchReports}
            placeholder={messages.searchReports}
            maxLength={200}
            value={input}
            onChange={event => setInput(event.target.value)}
            className="w-56 min-w-0 flex-1 bg-transparent text-[13px] text-content outline-none placeholder:text-muted"
          />
          <button type="button" aria-label={messages.clearSearch}
            className="grid size-5 cursor-pointer place-items-center bg-transparent hover:text-content disabled:invisible"
            disabled={!input} onClick={() => setInput('')}><X size={14} /></button>
        </div>
        <IconButton className="max-[801px]:hidden" aria-label={messages.shortcuts}
          title={`${messages.shortcuts} (?)`} onClick={() => setHelpOpen(true)}>
          <Keyboard size={16} />
        </IconButton>
        <IconButton
          aria-label={messages.clearFilters}
          title={messages.clearFilters}
          disabled={!filtered && !input}
          onClick={clearFilters}
        >
          <FilterX size={15} />
        </IconButton>
        <IconButton
          onClick={refreshReports}
          disabled={loading}
          aria-label={messages.refresh}
          title={messages.refresh}
        >
          <RefreshCw size={15} strokeWidth={2} className={loading ? 'animate-spin [animation-duration:750ms]' : undefined} />
        </IconButton>
      </div>
      <div className="-mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line max-[1120px]:pb-2">
        <div className="flex flex-wrap items-center gap-1 max-[801px]:w-full max-[801px]:justify-between max-[801px]:gap-0" role="tablist" aria-label={messages.filter}>
          {FILTER_TABS.map((tab, index) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab}
              tabIndex={statusFilter === tab ? 0 : -1}
              onKeyDown={(event) => {
                const count = FILTER_TABS.length;
                const targets: Record<string, number> = {
                  ArrowRight: (index + 1) % count,
                  ArrowLeft: (index + count - 1) % count,
                  Home: 0, End: count - 1,
                };
                const next = targets[event.key];
                if (next === undefined) return;
                event.preventDefault();
                event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus();
                changeFilter(FILTER_TABS[next]);
              }}
              className="shrink-0 cursor-pointer border-b-2 border-transparent bg-transparent p-3 text-[13px] font-medium text-muted transition-colors hover:text-content focus-visible:-outline-offset-3 aria-selected:border-link aria-selected:font-semibold aria-selected:text-link max-[801px]:px-1 max-[361px]:text-[12px]"
              onClick={() => changeFilter(tab)}
            >
              {messages[tab]}
            </button>
          ))}
        </div>

        <SeverityFilter value={severity} onChange={next => {
          setSeverity(next);
          setPage(0);
          setSelectedReportId(null);
        }} />
      </div>

      {error && <ErrorAlert>{error}</ErrorAlert>}

      {loading && !data && <div className="rounded-[14px] border border-dashed border-line bg-surface px-6 py-10 text-center text-muted">{messages.loadingReports}</div>}

      {!loading && data && data.items.length === 0 && (
        <div className="rounded-[14px] border border-line bg-surface px-6 py-[clamp(48px,10vh,112px)] text-center text-muted">
          <div className="mx-auto mb-3.5 grid size-12 place-items-center rounded-[14px] border border-(--accent-border) bg-(--accent-soft) text-action" aria-hidden="true">
            <Inbox size={22} strokeWidth={1.8} />
          </div>
          <h3 className="m-0 mb-2 text-content">{!filtered ? messages.ready : messages.noMatches}</h3>
          <p className="mx-auto my-0 max-w-[440px] text-[14px] leading-[1.55]">
            {!filtered ? messages.readyHint : messages.filterHint}
          </p>
          <Button
            className="mt-3.5"
            onClick={() => !filtered ? setEmbedModalOpen(true) : clearFilters()}
          >
            {filtered ? <FilterX size={15} /> : <Code2 size={15} aria-hidden="true" />}
            <span>{!filtered ? messages.getSnippet : messages.allReports}</span>
          </Button>
        </div>
      )}

      {data && data.items.length > 0 && (
        <div aria-busy={loading} inert={loading} data-reading={selectedReportId && selectedReport?.id === selectedReportId ? '' : undefined}
          className="group grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.25fr)] rounded-xl border border-line bg-surface min-[801px]:min-h-80 min-[801px]:flex-1 min-[801px]:[contain:size] max-[801px]:block">
          <div ref={list} className="flex min-h-0 flex-col rounded-l-xl border-e border-line min-[801px]:overflow-y-auto min-[801px]:[scrollbar-gutter:stable] max-[801px]:overflow-hidden max-[801px]:rounded-xl max-[801px]:border-0 max-[801px]:group-data-reading:hidden">
            {data.items.map((report) => {
              const isSelected = selectedReport?.id === report.id;
              const createdAt = new Date(report.createdAt);
              return (
                <button
                  key={report.id}
                  data-report={report.id}
                  type="button"
                  aria-current={isSelected || undefined}
                  className="relative flex w-full shrink-0 cursor-pointer flex-col items-stretch gap-2 border-b border-line bg-surface p-4.5 text-left wrap-anywhere transition-colors hover:bg-subtle focus-visible:-outline-offset-3 min-[801px]:aria-current:bg-(--selection) min-[801px]:aria-current:shadow-[inset_3px_0_var(--link)]"
                  onClick={() => setSelectedReportId(report.id)}
                >
                  {detail.progressId === report.id && !isSelected && (
                    <span role="status" className="absolute inset-y-0 left-0.5 flex items-center text-link">
                      <LoaderCircle size={14} className="motion-safe:animate-spin" aria-hidden="true" />
                      <span className="sr-only">{messages.loadingDiagnostics}</span>
                    </span>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[14px] font-semibold text-content">{report.title}</span>
                    <SeverityBadge severity={report.severity} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[12px] text-muted">
                    <StatusBadge status={report.status} />
                    <time dateTime={report.createdAt} title={formatDate(createdAt)}>{formatInboxDate(createdAt)}</time>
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
            <article ref={panel} aria-busy={detail.loading} inert={detail.switching}
              className="min-h-0 wrap-anywhere rounded-xl bg-surface p-[clamp(18px,2.4vw,36px)] min-[801px]:overflow-y-auto min-[801px]:[scrollbar-gutter:stable] max-[801px]:hidden max-[801px]:group-data-reading:block">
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

              {selectedReport.hasRecording && (
                <ReportRecording key={selectedReport.id} projectId={project.id} reportId={selectedReport.id} />
              )}
              {selectedReport.hasScreenshot && (
                <ReportScreenshot key={selectedReport.id} projectId={project.id} reportId={selectedReport.id} />
              )}

              <dl className="m-0 grid grid-cols-2 gap-3 border-t border-line pt-4 max-[1051px]:grid-cols-1">
                <ReportFact icon={Globe} label={messages.url}>
                  {pageUrl ? (
                    <a
                      href={pageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-link underline underline-offset-3"
                    >
                      {pageUrl}
                    </a>
                  ) : (
                    '—'
                  )}
                </ReportFact>
                <ReportFact icon={Mail} label={messages.reporter}>
                  {selectedReport.reporterEmail ?? messages.anonymous}
                </ReportFact>
                <ReportFact icon={Clock} label={messages.submitted}>
                  <time dateTime={selectedReport.createdAt}>{formatDateTime(new Date(selectedReport.createdAt))}</time>
                </ReportFact>
              </dl>
              {detail.progressId === selectedReport.id && (
                <div role="status" className="mt-4 flex items-center gap-2 text-[13px] text-muted">
                  <LoaderCircle size={14} className="motion-safe:animate-spin" aria-hidden="true" />
                  {messages.loadingDiagnostics}
                </div>
              )}
              {detail.failed && (
                <div role="alert" className="mt-4 text-[13px] text-danger">
                  {messages.diagnosticsFailed}
                  <button type="button" className="cursor-pointer bg-transparent font-semibold text-link" onClick={detail.retry}>
                    {messages.retry}
                  </button>
                </div>
              )}
              {(detail.diagnostics || (selectedReport.userAgent && (!detail.loading || detail.switching))) && (
                <div className="mt-4">
                  <TechnicalDetails key={selectedReport.id} diagnostics={detail.diagnostics} userAgent={selectedReport.userAgent} />
                </div>
              )}
              <ReportActivity key={`${selectedReport.id}-${selectedReport.status}-${refreshVersion}`} projectId={project.id} reportId={selectedReport.id}
                submittedAt={selectedReport.createdAt} drafts={drafts} />
            </article>
          )}
        </div>
      )}

      {helpOpen && <ShortcutHelp onDismiss={() => setHelpOpen(false)} />}

      <EmbedCodeModal
        open={embedModalOpen}
        project={project}
        onClose={() => setEmbedModalOpen(false)}
        onCustomize={() => setSettingsTab('widget')}
      />

      {settingsTab && (
        <ProjectSettingsModal
          initialTab={settingsTab}
          fromInstall={embedModalOpen}
          project={project}
          onClose={() => setSettingsTab(null)}
          onProjectUpdated={onProjectUpdated}
          onProjectDeleted={onProjectDeleted}
        />
      )}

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
