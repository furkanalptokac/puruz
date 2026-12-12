import { useEffect, useState } from 'react';
import { getProjectReport } from '../../api/reports';
import type { BugReportResponse, ReportDiagnostics } from '../../types/api';

export function useReportDetails(items: BugReportResponse[] | undefined, selectedId: string | null) {
  const [snapshots, setSnapshots] = useState<Map<string, ReportDiagnostics | null>>(() => new Map());
  const [visibleId, setVisibleId] = useState<string | null>(null);
  const [progressId, setProgressId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const requested = items?.find((item) => item.id === selectedId) ?? items?.[0];
  const id = requested?.id;
  const projectId = requested?.projectId;
  const failed = id === failedId;
  const loading = Boolean(requested?.hasDiagnostics && !requested.diagnostics && !snapshots.has(requested.id) && !failed);

  useEffect(() => {
    if (!id || !projectId) {
      // Keep snapshots only for the current list page.
      setSnapshots((current) => current.size ? new Map() : current);
      setVisibleId(null);
      setFailedId(null);
      return;
    }
    if (!failed) setFailedId(null);
    if (!loading) {
      setVisibleId(id);
      return;
    }

    // Fast requests should never flash a loading indicator.
    const timer = window.setTimeout(() => setProgressId(id), 180);
    const controller = new AbortController();
    const { signal } = controller;
    getProjectReport(projectId, id, signal).then((detail) => {
      if (signal.aborted) return;
      setSnapshots((current) => new Map(current).set(id, detail.diagnostics ?? null));
    }).catch(() => {
      if (!signal.aborted) setFailedId(id);
    });
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      setProgressId(null);
    };
  }, [projectId, id, loading, failed]);

  // Switch the whole article at once, including its actions and technical details.
  const visible = loading ? items?.find((item) => item.id === visibleId) : undefined;
  const report = visible ?? requested;
  const diagnostics = report && (report.diagnostics ?? snapshots.get(report.id) ?? undefined);

  return {
    report,
    diagnostics,
    failed,
    loading,
    switching: loading && report?.id !== id,
    progressId: loading && progressId === id ? id : null,
    retry: () => setFailedId(null),
  };
}
