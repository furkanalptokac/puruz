import { useCallback, useEffect, useState } from 'react';
import { getApiBaseUrl } from '../../api/client';
import { deleteReport, listProjectReports, updateReportStatus } from '../../api/reports';
import type {
  BugReportResponse,
  PageResponse,
  ProjectResponse,
  ReportStatus,
} from '../../types/api';

interface ReportBoardProps {
  project: ProjectResponse;
}

const STATUS_OPTIONS: ReportStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const FILTER_TABS: Array<{ label: string; value: ReportStatus | 'ALL' }> = [
  { label: 'All', value: 'ALL' },
  { label: 'Open', value: 'OPEN' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Closed', value: 'CLOSED' },
];

export function ReportBoard({ project }: ReportBoardProps) {
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<BugReportResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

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

  async function handleDelete(reportId: string) {
    setBusyReportId(reportId);
    setError(null);
    try {
      await deleteReport(project.id, reportId);
      if (selectedReportId === reportId) {
        setSelectedReportId(null);
      }
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete report.');
    } finally {
      setBusyReportId(null);
    }
  }

  async function copyText(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLabel(label);
      setTimeout(() => setCopiedLabel(null), 1800);
    } catch {
      setCopiedLabel(null);
    }
  }

  const apiBaseUrl = getApiBaseUrl();
  const embedSnippet = `<script src="https://your-cdn/puruz-widget.iife.js" data-project-key="${project.publicKey}" data-api-url="${apiBaseUrl}"></script>`;

  const selectedReport =
    data?.items.find((item) => item.id === selectedReportId) ?? data?.items[0] ?? null;

  return (
    <section className="board">
      <header className="board-header">
        <div>
          <h2 className="board-title">{project.name}</h2>
          <p className="board-meta">
            Public key: <code className="inline-code">{project.publicKey}</code>
            <button
              type="button"
              className="btn-link"
              onClick={() => void copyText('key', project.publicKey)}
            >
              {copiedLabel === 'key' ? 'Copied!' : 'Copy key'}
            </button>
            <span className="dot-sep">·</span>
            <button
              type="button"
              className="btn-link"
              onClick={() => void copyText('snippet', embedSnippet)}
            >
              {copiedLabel === 'snippet' ? 'Snippet copied!' : 'Copy widget embed snippet'}
            </button>
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => void loadReports()}
          disabled={loading}
        >
          Refresh
        </button>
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
        <div className="state-box">
          <h3>No bug reports yet</h3>
          <p>
            Embed the Pürüz widget on your site with key{' '}
            <code className="inline-code">{project.publicKey}</code> and submit a report to see it
            appear here.
          </p>
          <pre className="code-block">{embedSnippet}</pre>
        </div>
      )}

      {!loading && data && data.items.length > 0 && (
        <div className="reports-split">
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
                    className="btn-danger btn-sm"
                    disabled={busyReportId === selectedReport.id}
                    onClick={() => void handleDelete(selectedReport.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <h3 className="detail-title">{selectedReport.title}</h3>
              <p className="detail-description">{selectedReport.description}</p>

              <dl className="metadata-grid">
                <div>
                  <dt>Page URL</dt>
                  <dd>{selectedReport.pageUrl ?? '—'}</dd>
                </div>
                <div>
                  <dt>Reporter Email</dt>
                  <dd>{selectedReport.reporterEmail ?? 'Anonymous'}</dd>
                </div>
                <div>
                  <dt>User Agent</dt>
                  <dd className="mono-small">{selectedReport.userAgent ?? '—'}</dd>
                </div>
                <div>
                  <dt>Submitted</dt>
                  <dd>{new Date(selectedReport.createdAt).toLocaleString()}</dd>
                </div>
              </dl>
            </article>
          )}
        </div>
      )}
    </section>
  );
}
