import { useLayoutEffect, useRef } from 'react';
import { Monitor } from 'lucide-react';
import { resolveLanguage } from '../../../../../packages/widget/src/i18n';
import { createWidgetView } from '../../../../../packages/widget/src/view';
import { useI18n } from '../../i18n';
import type { WidgetSettings } from '../../types/api';

export function WidgetPreview({ settings, previewing }: { settings: WidgetSettings; previewing: boolean }) {
  const { messages } = useI18n();
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof createWidgetView> | null>(null);

  useLayoutEffect(() => {
    const target = container.current!;
    const previous = view.current;
    if (previous && target.firstElementChild?.getAttribute('lang') === resolveLanguage(settings.language, navigator.language)) {
      previous.applyAppearance(settings);
      return;
    }

    // Rebuild translated fields without dropping the visitor's sample input.
    const host = document.createElement('div');
    const next = createWidgetView(host, settings, { preview: true });
    if (previous) {
      const values = new FormData(previous.form);
      next.form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[name]').forEach((field) => {
        field.value = String(values.get(field.name) ?? '');
      });
      next.setOpen(previous.panel.classList.contains('open'), false);
    }
    target.replaceChildren(host);
    view.current = next;
  }, [settings]);

  return (
    <section id="widget-preview" aria-label={messages.preview}
      className={`flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto overscroll-contain border-l border-line bg-canvas p-5 max-[881px]:p-4 max-[781px]:border-0 [@media(height<760px)]:gap-3 [@media(height<760px)]:py-3 ${previewing ? '' : 'max-[781px]:hidden'}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px] text-muted">
        <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-content">
          <Monitor size={16} aria-hidden="true" />{messages.preview}
        </span>
        {messages.previewHint}
      </div>
      <div ref={container}
        className="flex min-h-[152px] flex-1 flex-col justify-end bg-[radial-gradient(var(--border)_0.8px,transparent_0.8px)] [background-size:16px_16px] [container-type:size]" />
    </section>
  );
}
