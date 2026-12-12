import { ImageIcon, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getReportScreenshot } from '../../api/reports';
import { Modal } from '../../components/Modal';
import { useI18n } from '../../i18n';

export function ReportScreenshot({ projectId, reportId }: { projectId: string; reportId: string }) {
  const { messages } = useI18n();
  const [attempt, setAttempt] = useState(0);
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [actualSize, setActualSize] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    getReportScreenshot(projectId, reportId, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [projectId, reportId, attempt]);

  return (
    <div className="mb-5 flex min-h-32 items-center justify-center overflow-hidden rounded-xl border border-line bg-canvas">
      {failed ? (
        <div role="alert" className="flex flex-wrap justify-center gap-2 p-3 text-[13px] text-muted">
          {messages.screenshotError}
          <button type="button" className="cursor-pointer bg-transparent font-semibold text-link"
            onClick={() => { setFailed(false); setUrl(undefined); setAttempt(attempt + 1); }}>
            {messages.retry}
          </button>
        </div>
      ) : url ? (
        <button type="button" className="group relative block h-32 w-full cursor-zoom-in bg-transparent p-0 focus-visible:-outline-offset-2"
          aria-label={messages.screenshotOpen} onClick={() => { setActualSize(false); setOpen(true); }}>
          <img className="size-full object-contain" src={url} alt={messages.screenshot} onError={() => setFailed(true)} />
          <span className="absolute right-2 bottom-2 flex items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-content shadow-(--shadow-card) group-hover:text-link">
            <Maximize2 size={14} />{messages.screenshot}
          </span>
        </button>
      ) : (
        <span role="status" className="flex items-center gap-2 text-[13px] text-muted">
          <ImageIcon size={16} />{messages.screenshotLoading}
        </span>
      )}
      {open && url && (
        <Modal size="screenshot" title={messages.screenshot} icon={<ImageIcon size={18} />} onDismiss={() => setOpen(false)}>
          <div className="max-h-[calc(100dvh-180px)] overflow-auto overscroll-contain bg-canvas" tabIndex={0}>
            <img src={url} alt={messages.screenshot} className={actualSize
              ? 'mx-auto block max-w-none'
              : 'mx-auto block max-h-[calc(100dvh-180px)] max-w-full object-contain'} />
          </div>
          <div className="flex justify-center border-t border-line p-2">
            <button type="button" onClick={() => setActualSize(!actualSize)}
              className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md bg-transparent px-3 text-[13px] font-semibold text-content hover:bg-subtle">
              {actualSize ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
              {actualSize ? messages.fitImage : messages.originalSize}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
