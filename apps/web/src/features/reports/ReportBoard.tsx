import {
  ArrowLeft,
  Check,
  Clock,
  Code2,
  Copy,
  Globe,
  Inbox,
  KeyRound,
  Mail,
  Monitor,
  RefreshCw,
  Settings,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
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
const FILTER_TABS: Array<{ label: string; value: ReportStatus | 'ALL' }> = [
  { label: 'All', value: 'ALL' },
  { label: 'Open', value: 'OPEN' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Closed', value: 'CLOSED' },
];

export function ReportBoard({
  project,
  onProjectUpdated,
  onProjectDeleted,
}: ReportBoardProps) {
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<BugReportResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [pendingDeleteReport, setPendingDeleteReport] = useState<BugReportResponse | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listProjectReports({
        projectId: project.id,
        status: statusFilter,
        page,
        size: 20,
      });
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bug reports.');
    } finally {
      setLoading(false);
    }
  }, [project.id, statusFilter, page]);

  useEffect(() => {
    setPage(0);
    setSelectedReportId(null);
  }, [project.id, statusFilter]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  async function handleStatusChange(reportId: string, nextStatus: ReportStatus) {
    setBusyReportId(reportId);
    setError(null);
    try {
      const updated = await updateReportStatus(project.id, reportId, nextStatus);
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) => (item.id === reportId ? updated : item)),
            }
          : prev
      );
      if (statusFilter !== 'ALL' && updated.status !== statusFilter) {
        void loadReports();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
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
      setPendingDeleteReport(null);
      if (selectedReportId === reportId) {
        setSelectedReportId(null);
      }
      await loadReports();
    } catch (err) {
      setPendingDeleteReport(null);
      setError(err instanceof Error ? err.message : 'Failed to delete report.');
    } finally {
      setBusyReportId(null);
    }
  }

  async function handleCopyKey() {
    try {
      await navigator.clipboard.writeText(project.publicKey);
      setKeyCopied(true);
      window.setTimeout(() => setKeyCopied(false), 1800);
    } catch {
      setKeyCopied(false);
    }
  }

  const selectedReport =
    data?.items.find((item) => item.id === selectedReportId) ?? data?.items[0] ?? null;

  const shortKey = `${project.publicKey.slice(0, 10)}…${project.publicKey.slice(-4)}`;

  return (
    <section className="board">
      <header className="board-header">
        <div className="board-header-left">
          <div className="board-heading"><p>{project.name}</p><h1 className="board-title">Report inbox</h1></div>
          <div className="board-key-chip" title={project.publicKey}>
            <KeyRound size={12} strokeWidth={2} aria-hidden="true" />
            <span>{shortKey}</span>
            <button
              type="button"
              className="chip-icon-btn"
              onClick={() => void handleCopyKey()}
              aria-label={keyCopied ? 'Public key copied' : 'Copy public key'}
              title={keyCopied ? 'Copied!' : 'Copy public key'}
            >
              {keyCopied ? <Check size={13} strokeWidth={2.4} /> : <Copy size={13} strokeWidth={2} />}
            </button>
          </div>
        </div>

        <div className="board-toolbar">
          <button
            type="button"
            className="btn-secondary btn-icon-inline"
            onClick={() => setEmbedModalOpen(true)}
            aria-label="Install widget"
            title="Install widget (<script> / React)"
          >
            <Code2 size={16} strokeWidth={2} /> Install widget
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => void loadReports()}
            disabled={loading}
            aria-label="Refresh reports"
            title="Refresh reports"
          >
            <RefreshCw size={15} strokeWidth={2} className={loading ? 'spin' : undefined} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSettingsModalOpen(true)}
            aria-label="Project settings"
            title="Project settings"
          >
            <Settings size={16} strokeWidth={2} />
          </button>
        </div>
      </header>

      <div className="filter-bar" role="tablist" aria-label="Filter reports by status">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.value}
            className={statusFilter === tab.value ? 'filter-pill active' : 'filter-pill'}
            onClick={() => setStatusFilter(tab.value)}
          >
            {tab.label}
          </button>
        ))}
        {data && (
          <span className="count-badge">
            {data.totalElements} {data.totalElements === 1 ? 'report' : 'reports'}
          </span>
        )}
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      {loading && <div className="state-box">Loading bug reports...</div>}

      {!loading && data && data.items.length === 0 && (
        <div className="state-box empty-board-box">
          <div className="empty-icon-circle" aria-hidden="true">
            <Inbox size={22} strokeWidth={1.8} />
          </div>
          <h3>{statusFilter === 'ALL' ? 'Your inbox is ready' : 'No matching reports'}</h3>
          <p>
            {statusFilter === 'ALL' ? 'Install the widget to collect your first bug report.' : 'Try another status to see more reports.'}
          </p>
          <button
            type="button"
            className="btn-primary btn-icon-inline"
            style={{ marginTop: '14px' }}
            onClick={() => statusFilter === 'ALL' ? setEmbedModalOpen(true) : setStatusFilter('ALL')}
          >
            <Code2 size={15} strokeWidth={2} aria-hidden="true" />
            <span>{statusFilter === 'ALL' ? 'Get install snippet' : 'View all reports'}</span>
          </button>
        </div>
      )}

      {!loading && data && data.items.length > 0 && (
        <div className={selectedReportId && selectedReport?.id === selectedReportId ? "reports-split reading" : "reports-split"}>
          <div className="report-list-pane">
            {data.items.map((report) => {
              const isSelected = selectedReport?.id === report.id;
              return (
                <button
                  key={report.id}
                  type="button"
                  className={isSelected ? 'report-row selected' : 'report-row'}
                  onClick={() => setSelectedReportId(report.id)}
                >
                  <div className="report-row-top">
                    <span className="report-row-title">{report.title}</span>
                    <span className={`badge severity-${report.severity.toLowerCase()}`}>
                      {report.severity}
                    </span>
                  </div>
                  <p className="report-row-desc">{report.description}</p>
                  <div className="report-row-meta">
                    <span className={`badge status-${report.status.toLowerCase()}`}>
                      {report.status.replace('_', ' ')}
                    </span>
                    <span>{new Date(report.createdAt).toLocaleString()}</span>
                  </div>
                </button>
              );
            })}

            {data.totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <span className="pagination-label">
                  Page {data.page + 1} of {data.totalPages}
                </span>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={page + 1 >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </div>

          {selectedReport && (
            <article className="report-detail-pane">
              <button type="button" className="back-to-list btn-secondary" onClick={() => setSelectedReportId(null)}><ArrowLeft size={14} /> Reports</button>
              <div className="detail-header">
                <div className="detail-badges">
                  <span className={`badge severity-${selectedReport.severity.toLowerCase()}`}>
                    {selectedReport.severity}
                  </span>
                  <span className={`badge status-${selectedReport.status.toLowerCase()}`}>
                    {selectedReport.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="detail-actions">
                  <label className="status-select-wrap">
                    <span className="sr-only">Report status</span>
                    <select
                      aria-label="Update report status"
                      value={selectedReport.status}
                      disabled={busyReportId === selectedReport.id}
                      onChange={(e) =>
                        void handleStatusChange(selectedReport.id, e.target.value as ReportStatus)
                      }
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    disabled={busyReportId === selectedReport.id}
                    onClick={() => setPendingDeleteReport(selectedReport)}
                    aria-label="Delete report"
                    title="Delete report"
                  >
                    <Trash2 size={15} strokeWidth={2} />
                  </button>
                </div>
              </div>

              <h3 className="detail-title">{selectedReport.title}</h3>
              <p className="detail-description">{selectedReport.description}</p>

              <dl className="metadata-grid">
                <div className="meta-card">
                  <dt>
                    <Globe size={12} strokeWidth={2} aria-hidden="true" />
                    <span>Page URL</span>
                  </dt>
                  <dd>
                    {selectedReport.pageUrl ? (
                      <a
                        href={selectedReport.pageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="meta-link"
                      >
                        {selectedReport.pageUrl}
                      </a>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                <div className="meta-card">
                  <dt>
                    <Mail size={12} strokeWidth={2} aria-hidden="true" />
                    <span>Reporter</span>
                  </dt>
                  <dd>{selectedReport.reporterEmail ?? 'Anonymous'}</dd>
                </div>
                <div className="meta-card">
                  <dt>
                    <Clock size={12} strokeWidth={2} aria-hidden="true" />
                    <span>Submitted</span>
                  </dt>
                  <dd>{new Date(selectedReport.createdAt).toLocaleString()}</dd>
                </div>
                <div className="meta-card">
                  <dt>
                    <Monitor size={12} strokeWidth={2} aria-hidden="true" />
                    <span>User Agent</span>
                  </dt>
                  <dd className="mono-small">{selectedReport.userAgent ?? '—'}</dd>
                </div>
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
        title="Delete bug report?"
        description={
          pendingDeleteReport
            ? `"${pendingDeleteReport.title}" will be permanently removed from this project.`
            : ''
        }
        confirmLabel="Delete report"
        tone="danger"
        busy={pendingDeleteReport !== null && busyReportId === pendingDeleteReport.id}
        onConfirm={handleConfirmDeleteReport}
        onCancel={() => setPendingDeleteReport(null)}
      />
    </section>
  );
}
