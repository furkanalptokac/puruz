import { ChevronDown, Globe, Monitor, Terminal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { detectDevice } from '../../../../../packages/widget/src/diagnostics';
import { messages as widgetMessages } from '../../../../../packages/widget/src/i18n';
import { useI18n } from '../../i18n';
import type { ReportDiagnostics } from '../../types/api';

function EventGroup({ title, icon: Icon, count, children }: {
  title: string;
  icon: LucideIcon;
  count: number;
  children: ReactNode;
}) {
  return (
    <details open className="group rounded-xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-3 text-[13px] font-semibold">
        <Icon size={15} className="text-muted" aria-hidden="true" />{title}
        <span className="rounded-md bg-subtle px-1.5 py-0.5 text-[11px] tabular-nums">{count}</span>
        <ChevronDown size={14} className="ml-auto text-muted group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ol className="m-0 list-none p-0 max-[801px]:max-h-72 max-[801px]:overflow-y-auto">{children}</ol>
    </details>
  );
}

function dimensions(width?: number, height?: number) {
  return width && height ? width + ' × ' + height : null;
}

export function TechnicalDetails({ diagnostics, userAgent }: {
  diagnostics?: ReportDiagnostics;
  userAgent?: string | null;
}) {
  const { messages, locale, formatEventTime, number } = useI18n();
  const labels = widgetMessages[locale];
  const { device, consoleErrors = [], networkErrors = [] } = diagnostics ?? {};
  const detected = detectDevice(userAgent ?? '');
  const browser = device?.browser ?? detected.browser;
  const version = device?.browserVersion ?? (browser === detected.browser ? detected.browserVersion : null);
  const fields = [
    [messages.browser, [browser, version].filter(Boolean).join(' ')],
    [messages.operatingSystem, device?.os ?? detected.os],
    [messages.displaySize, dimensions(device?.screenWidth, device?.screenHeight)],
    [messages.viewportSize, dimensions(device?.viewportWidth, device?.viewportHeight)],
    [messages.deviceLanguage, device?.language],
  ].filter(([, value]) => value);
  const row = 'grid gap-1.5 border-t border-line px-3.5 py-3 text-[12px]';
  const meta = 'flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-muted tabular-nums';
  return (
    <div className="grid min-w-0 gap-3">
      {(fields.length > 0 || userAgent) && (
        <section className="rounded-xl border border-line bg-surface p-3.5">
          <h4 className="m-0 flex items-center gap-2 text-[13px] font-semibold">
            <Monitor size={15} className="text-muted" aria-hidden="true" />{messages.technicalDetails}
          </h4>
          <dl className="mt-3 mb-0 grid grid-cols-[repeat(auto-fit,minmax(min(138px,100%),1fr))] gap-3">
            {fields.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="mb-1 text-[11px] text-muted">{label}</dt>
                <dd className="m-0 text-[12px] font-medium wrap-anywhere tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {userAgent && (
            <details className="mt-3 border-t border-line pt-2.5 text-[12px] text-muted">
              <summary className="cursor-pointer hover:text-content">{messages.userAgent}</summary>
              <code className="mt-2 block text-[11px] leading-relaxed wrap-anywhere">{userAgent}</code>
            </details>
          )}
        </section>
      )}
      {consoleErrors.length > 0 && (
        <EventGroup title={labels.consoleErrors} icon={Terminal} count={consoleErrors.length}>
          {consoleErrors.map((entry, i) => (
            <li key={i} className={row}>
              <div className={meta}>
                <span className="font-medium text-danger">{labels[entry.kind]}</span>
                <time dateTime={new Date(entry.timestamp).toISOString()}>{formatEventTime(entry.timestamp)}</time>
              </div>
              <code className="leading-relaxed wrap-anywhere">{entry.message}</code>
            </li>
          ))}
        </EventGroup>
      )}
      {networkErrors.length > 0 && (
        <EventGroup title={labels.networkErrors} icon={Globe} count={networkErrors.length}>
          {networkErrors.map((entry, i) => (
            <li key={i} className={row}>
              <div className={meta}>
                <span className="flex items-center gap-2">
                  <span className="rounded bg-(--danger-bg) px-1.5 py-0.5 font-semibold text-danger">
                    {entry.failure ? labels[entry.failure] : entry.status}
                  </span>
                  {number.format(entry.durationMs)} ms
                </span>
                <time dateTime={new Date(entry.timestamp).toISOString()}>{formatEventTime(entry.timestamp)}</time>
              </div>
              <code className="leading-relaxed wrap-anywhere"><b>{entry.method}</b> {entry.path}</code>
            </li>
          ))}
        </EventGroup>
      )}
    </div>
  );
}
