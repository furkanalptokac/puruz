import { Modal } from '../../components/Modal';
import { Hint, Input } from '../../components/Fields';
import { useI18n } from '../../i18n';
import { useToast } from '../../components/Toast';
import { Check, Code2, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getApiBaseUrl } from '../../api/client';
import type { ProjectResponse } from '../../types/api';

interface EmbedCodeModalProps {
  open: boolean;
  project: ProjectResponse;
  onClose: () => void;
  onCustomize: () => void;
}

type EmbedTab = 'html' | 'react';

// Keep quoted values intact, including escaped quotes in a JSX button label.
const snippetTokens = {
  html: /("[^"]*"|[\w-]+)/,
  react: /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\w+)/,
};

function tokenColor(token: string) {
  if (/^["']/.test(token)) return 'text-emerald-200';
  if (token === 'script') return 'text-rose-300';
  if (['import', 'from', 'export', 'function', 'return'].includes(token)) return 'text-violet-300';
  if (/^[A-Z]/.test(token)) return 'text-amber-200';
  return 'text-sky-300';
}

function HighlightedSnippet({ code, method }: { code: string; method: EmbedTab }) {
  const parts = code.split(snippetTokens[method]);
  return (
    <pre className="m-0 overflow-x-auto p-3.5 text-[12px] leading-[1.65] text-(--code-text)">
      <code className="font-mono">
        {parts.map((part, index) => index % 2 === 0
          ? part
          : <span key={index} className={tokenColor(part)}>{part}</span>)}
      </code>
    </pre>
  );
}

export function EmbedCodeModal({ open, project, onClose, onCustomize }: EmbedCodeModalProps) {
  const { messages } = useI18n();
  const notify = useToast();
  const [tab, setTab] = useState<EmbedTab>('html');
  const [copied, setCopied] = useState(false);
  const [label, setLabel] = useState('');

  useEffect(() => {
    setLabel('');
  }, [project.id]);

  useEffect(() => {
    if (!open) return;

    setCopied(false);
  }, [open]);

  if (!open) return null;

  const apiBaseUrl = getApiBaseUrl();
  const buttonLabel = label.trim();
  const htmlLabel = buttonLabel.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

  const htmlSnippet = `<script
  src="https://your-cdn/puruz-widget.iife.js"
  data-project-key="${project.publicKey}"
  data-api-url="${apiBaseUrl}"${buttonLabel ? `\n  data-button-label="${htmlLabel}"` : ''}
  defer
></script>`;

  const reactSnippet = `import { PuruzWidget } from '@puruz/react';

export function App() {
  return (
    <PuruzWidget
      projectKey="${project.publicKey}"
      apiUrl="${apiBaseUrl}"${buttonLabel ? `\n      buttonLabel={${JSON.stringify(buttonLabel)}}` : ''}
    />
  );
}`;

  const activeSnippet = tab === 'html' ? htmlSnippet : reactSnippet;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      notify('snippetCopied');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal
      size="embed"
      title={messages.install}
      description={messages.installHint(project.name)}
      icon={<Code2 size={18} />}
      closeLabel={messages.closeInstall}
      onDismiss={onClose}
    >
      <div className="flex flex-wrap gap-1 border-b border-line px-5.5 pt-2.5" role="tablist" aria-label={messages.installMethod}>
        {(['html', 'react'] as const).map((method) => (
          <button
            key={method}
            type="button"
            role="tab"
            aria-selected={tab === method}
            className="-mb-px cursor-pointer border-b-2 border-transparent bg-transparent px-3 pt-2 pb-2.5 text-[13px] font-semibold text-muted transition-colors hover:text-content aria-selected:border-action aria-selected:text-action"
            onClick={() => {
              setTab(method);
              setCopied(false);
            }}
          >
            {method === 'html' ? 'HTML <script>' : 'React (@puruz/react)'}
          </button>
        ))}
      </div>

      <div className="px-5.5 pt-5 pb-5.5">
        <button type="button" onClick={onCustomize}
          className="mb-4 cursor-pointer bg-transparent p-0 text-[13px] font-semibold text-link hover:underline">
          {messages.customizeWidget}
        </button>
        <Input
          label={messages.buttonLabel}
          hint={messages.buttonLabelHint}
          type="text" placeholder={project.widgetSettings?.buttonLabel || messages.buttonLabelExample} value={label}
          onChange={(event) => {
            setLabel(event.target.value);
            setCopied(false);
          }}
        />
        <div className="mt-4 overflow-hidden rounded-[10px] border border-(--code-border) bg-(--code-bg)">
          <div className="flex items-center justify-between border-b border-(--code-border) px-3 py-2 font-mono text-[11px] text-(--line)">
            <span>{tab === 'html' ? 'index.html' : 'App.tsx'}</span>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-1.25 rounded-md border border-(--code-border) bg-(--code-bg) px-2.25 py-1 text-[11px] font-semibold text-(--code-text) hover:border-(--sage) hover:bg-(--ink)"
              onClick={() => void handleCopy()}
              aria-label={messages.copySnippet}
            >
              {copied ? <Check size={14} strokeWidth={2.2} /> : <Copy size={14} strokeWidth={2} />}
              <span>{copied ? messages.copied : messages.copy}</span>
            </button>
          </div>
          <HighlightedSnippet code={activeSnippet} method={tab} />
        </div>

        <Hint className="mt-3">
          {tab === 'html'
            ? messages.htmlHint
            : messages.reactHint}
        </Hint>
      </div>
    </Modal>
  );
}
