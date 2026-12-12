import { LoaderCircle, Play, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getReportRecording } from '../../api/reports';
import { useI18n } from '../../i18n';

export function ReportRecording({ projectId, reportId }: { projectId: string; reportId: string }) {
  const { messages } = useI18n();
  const [attempt, setAttempt] = useState(0);
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!attempt) return;
    const controller = new AbortController();
    let src: string | undefined;
    getReportRecording(projectId, reportId, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      src = URL.createObjectURL(blob);
      setUrl(src);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [attempt, projectId, reportId]);

  const loading = attempt > 0 && !url && !failed;
  return (
    <section aria-label={messages.recording} className="mb-5 overflow-hidden rounded-xl border border-line bg-canvas">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-[13px] font-semibold">
        <span className="inline-flex items-center gap-2"><Video size={16} aria-hidden="true" />{messages.recording}</span>
        {!url && (
          <button type="button" disabled={loading}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-link enabled:hover:bg-subtle disabled:cursor-wait disabled:text-muted"
            onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>
            {loading ? <LoaderCircle size={14} className="animate-spin" /> : <Play size={14} />}
            {loading ? messages.recordingLoading : failed ? messages.retry : messages.playRecording}
          </button>
        )}
      </div>
      {url && (
        <video className="block max-h-[48dvh] w-full bg-black" src={url} controls playsInline muted autoPlay
          aria-label={messages.recording} onError={() => { setUrl(undefined); setFailed(true); }} />
      )}
      {failed && <p role="alert" className="m-0 px-3 pb-3 text-[13px] text-muted">{messages.recordingError}</p>}
    </section>
  );
}
