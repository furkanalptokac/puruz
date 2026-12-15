import { ArrowRightLeft, CircleDot, LockKeyhole, MessageSquareText, Send } from 'lucide-react';
import { sendNote } from './shortcuts';
import { useEffect, useState } from 'react';
import { addComment, listActivity } from '../../api/reports';
import { Button } from '../../components/Button';
import { useI18n } from '../../i18n';
import type { ReportActivityEntry } from '../../types/api';

interface Props {
  projectId: string;
  reportId: string;
  submittedAt: string;
  drafts: Map<string, string>;
}

export function ReportActivity({ projectId, reportId, drafts, submittedAt }: Props) {
  const { messages, formatDateTime } = useI18n();
  const [body, setBody] = useState(() => drafts.get(reportId) ?? '');
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [entries, setEntries] = useState<ReportActivityEntry[]>([]);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setFailed(false);
    setLoading(true);
    listActivity(projectId, reportId, page, signal).then(result => {
      if (signal.aborted) return;
      setEntries(previous => {
        if (!page) return result.items;
        const ids = new Set(previous.map(entry => entry.id));
        return [...previous, ...result.items.filter(entry => !ids.has(entry.id))];
      });
      setMore(page + 1 < result.totalPages);
    }).catch(() => {
      if (!signal.aborted) setFailed(true);
    }).finally(() => {
      if (!signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [projectId, reportId, page, attempt]);

  async function submit() {
    if (saving || !body.trim()) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await addComment(projectId, reportId, body.trim());
      if (drafts.get(reportId) === body) drafts.delete(reportId);
      setBody('');
      setPage(0);
      setAttempt(value => value + 1);
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-label={messages.activity} className="mt-5 border-t border-line pt-4">
      <h4 className="m-0 mb-3 flex items-center gap-2 text-[14px]">
        <MessageSquareText size={16} aria-hidden="true" />{messages.activity}
      </h4>
      <form aria-label={messages.internalNotes} className="rounded-xl border border-line bg-canvas p-2.5 focus-within:border-link"
        onSubmit={event => { event.preventDefault(); void submit(); }}>
        <textarea value={body} aria-label={messages.noteHint} placeholder={messages.noteHint}
          onKeyDown={event => {
            if (sendNote(event.nativeEvent)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            } else if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
              event.currentTarget.blur();
            }
          }}
          rows={2} maxLength={2000} disabled={saving}
          className="block w-full resize-y bg-transparent p-0 font-sans text-[13px] leading-relaxed text-content outline-none placeholder:text-muted"
          onChange={event => {
            const value = event.target.value;
            setBody(value);
            if (value) drafts.set(reportId, value);
            else drafts.delete(reportId);
          }}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-[11px] text-muted">
            <LockKeyhole size={12} aria-hidden="true" />{messages.notePrivate}
          </span>
          <Button small type="submit" disabled={saving || !body.trim()}>
            <Send size={13} aria-hidden="true" />{messages.addNote}
          </Button>
        </div>
        {saveFailed && <div className="mt-2 text-xs text-danger" role="alert">{messages.noteFailure}</div>}
      </form>
      <ol className="m-0 mt-4 list-none p-0 text-[13px]">
        {entries.map(entry => {
          const note = entry.kind === 'COMMENT';
          const Icon = note ? MessageSquareText : ArrowRightLeft;
          return (
            <li key={entry.id} className="relative ml-2 border-l border-line pb-4 pl-5">
              <span className="absolute top-0 -left-2.5 grid size-5 place-items-center bg-surface text-muted">
                <Icon size={14} aria-hidden="true" />
              </span>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-muted">
                <span className="leading-5">
                  <strong className="font-semibold text-content">{entry.author}</strong>
                  {!note && ` ${messages.changedStatus(messages[entry.fromStatus], messages[entry.toStatus])}`}
                </span>
                <time className="text-[11px]" dateTime={entry.createdAt}>
                  {formatDateTime(new Date(entry.createdAt))}
                </time>
              </div>
              {note && <p className="m-0 mt-1 leading-relaxed whitespace-pre-wrap">{entry.body}</p>}
            </li>
          );
        })}
        {!loading && !failed && !more && (
          <li className="relative ml-2 flex flex-wrap items-baseline justify-between gap-x-2 pl-5 leading-5 text-muted">
            <CircleDot aria-hidden="true" size={14} className="absolute top-0.75 -left-1.5" />
            {messages.reportCreated}
            <time className="text-[11px]" dateTime={submittedAt}>{formatDateTime(new Date(submittedAt))}</time>
          </li>
        )}
      </ol>
      {loading && <span role="status" className="sr-only">{messages.loadingActivity}</span>}
      {failed && <div className="mt-3 flex items-center gap-2 text-xs text-danger" role="alert">
        {messages.activityFailure}
        <Button small variant="ghost" onClick={() => setAttempt(value => value + 1)}>{messages.retry}</Button>
      </div>}
      {!failed && more && <Button small variant="ghost" className="mt-3" disabled={loading}
        onClick={() => setPage(value => value + 1)}>{messages.olderActivity}</Button>}
    </section>
  );
}
