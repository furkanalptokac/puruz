import { CalendarClock, RotateCcw } from 'lucide-react';
import { Button } from '../../components/Button';
import { settingsForm } from '../../components/Settings';
import { resetDateTime, setDateFormat, setTimeFormat, useI18n } from '../../i18n';
import { dateFormats, timeFormats } from '../../i18n/dateTime';
import { PreferenceFooter } from './PreferenceFooter';

// Fixed local time keeps the order of the day and month and the PM marker easy to compare.
const sample = new Date(2026, 11, 1, 21, 39);

export function DateTimeSettings() {
  const { messages, dateFormat, timeFormat, formatDate, formatTime, formatDateTime } = useI18n();

  return (
    <div className={settingsForm}>
      <div className="grid min-h-0 auto-rows-max content-start gap-4 overflow-y-auto overscroll-contain px-6 py-5 max-[881px]:px-4 [@media(height<610px)]:gap-2 [@media(height<610px)]:py-2.5">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-canvas px-4 py-3 [@media(height<610px)]:py-2 max-[481px]:gap-2 max-[481px]:px-3">
          <CalendarClock className="shrink-0 text-link max-[401px]:hidden" size={21} aria-hidden="true" />
          <div className="mr-auto min-w-0">
            <div className="mb-1 text-[12px] text-muted">{messages.previewShort}</div>
            <output aria-label={messages.previewShort} dir="auto" className="block text-[16px] font-semibold tabular-nums max-[481px]:text-[14px]">
              {formatDateTime(sample)}
            </output>
          </div>
          <Button small variant="ghost" onClick={resetDateTime} title={messages.resetFormatsHint}
            disabled={dateFormat === 'auto' && timeFormat === 'auto'} className="shrink-0 max-[401px]:px-2">
            <RotateCcw size={14} aria-hidden="true" />{messages.resetFormats}
          </Button>
        </div>

        <fieldset className="m-0 min-w-0 p-0">
          <legend className="mb-2.5 p-0 text-[13px] font-semibold [@media(height<610px)]:mb-1.5">{messages.dateFormat}</legend>
          <div className="overflow-hidden rounded-xl border border-line">
            {dateFormats.map((format) => (
              <label key={format}
                className="group flex min-h-9 cursor-pointer items-center gap-2.5 border-b border-line bg-surface px-3 text-[13px] last:border-b-0 hover:bg-subtle has-checked:bg-(--selection) has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-link pointer-coarse:min-h-11 max-[401px]:gap-2 max-[401px]:text-[12px]">
                <input type="radio" name="dateFormat" value={format} className="m-0 size-3.5 shrink-0 cursor-pointer accent-link"
                  checked={dateFormat === format} onChange={() => setDateFormat(format)} />
                {messages.datePatterns[format]}
                <span className="ml-auto tabular-nums text-muted group-has-checked:text-link" dir="auto">{formatDate(sample, format)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 min-w-0 p-0">
          <legend className="mb-2.5 p-0 text-[13px] font-semibold [@media(height<610px)]:mb-1.5">{messages.timeFormat}</legend>
          <div className="grid grid-cols-[1.3fr_1fr_1fr] max-[401px]:grid-cols-[1.65fr_1fr_1fr] gap-1 rounded-xl border border-line bg-canvas p-1">
            {timeFormats.map((format) => (
              <label key={format}
                className="group relative flex min-h-13 [@media(height<610px)]:min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-center text-[12px] text-muted hover:text-content has-checked:bg-surface has-checked:text-link has-checked:shadow-(--shadow-card) has-focus-visible:outline-2 has-focus-visible:outline-link forced-colors:has-checked:outline">
                <input type="radio" name="timeFormat" value={format} className="sr-only"
                  checked={timeFormat === format} onChange={() => setTimeFormat(format)} />
                <span className="text-balance">{messages.clockOptions[format]}</span>
                <span dir="auto" className="text-[13px] font-semibold text-content tabular-nums group-has-checked:text-link">{formatTime(sample, format)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <PreferenceFooter />
    </div>
  );
}
