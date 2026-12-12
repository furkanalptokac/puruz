import { Check, Copy, FileCode2, Terminal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useToast } from '../../components/Toast';
import { useI18n } from '../../i18n';

// All snippets are generated from fixed templates. Render the tokens as text, including user input.
const tokens = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|<\/?[\w-]+|@[\w-]+|[$\w-]+(?::[\w-]+)?)/g;
const keywords = new Set(['import', 'from', 'export', 'function', 'return', 'default', 'const', 'class',
  'readonly', 'let', 'type', 'true', 'defer', 'setup', '@render', '$props']);

function color(token: string) {
  if (/^["']/.test(token)) return 'text-emerald-200';
  if (keywords.has(token)) return 'text-violet-300';
  if (/^<\/?[A-Z]|^[@A-Z]/.test(token)) return 'text-amber-200';
  if (token.startsWith('<')) return 'text-rose-300';
  return 'text-sky-300';
}

function CopyButton({ value, command }: { value: string; command: boolean }) {
  const { messages } = useI18n();
  const notify = useToast();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      notify(command ? 'commandCopied' : 'snippetCopied');
    } catch {
      setCopied(false);
      notify('installCopyFailed', 'error');
    }
  }

  const title = command ? messages.copyCommand : messages.copySnippet;
  return (
    <button type="button" title={title} aria-label={title} onClick={() => void copy()}
      className="inline-flex min-h-7 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-(--code-border) bg-transparent px-2 font-sans text-[11px] font-semibold text-(--code-text) hover:border-(--sage) hover:bg-(--ink) focus-visible:outline-white">
      {copied ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
      <span className={command ? 'max-[541px]:sr-only' : ''}>{copied ? messages.copied : messages.copy}</span>
    </button>
  );
}

export function InstallCode({ value, file }: { value: string; file?: string }) {
  const panel = 'min-w-0 overflow-hidden rounded-xl border border-(--code-border) bg-(--code-bg) text-(--code-text)';
  if (!file) {
    return (
      <div className={`${panel} flex items-center gap-3 px-3 py-2.5`}>
        <Terminal size={15} aria-hidden="true" className="shrink-0 text-emerald-300 max-[401px]:hidden" />
        <code className="flex-1 font-mono text-[12px] leading-relaxed wrap-anywhere">{value}</code>
        <CopyButton key={value} value={value} command />
      </div>
    );
  }
  return (
    <div className={`${panel} flex min-h-52 flex-1 flex-col max-[741px]:min-h-0 max-[741px]:flex-none max-[741px]:overflow-clip`}>
      <div className="flex items-center justify-between gap-2 border-b border-(--code-border) bg-(--code-bg) px-3 py-2 max-[741px]:sticky max-[741px]:top-0">
        <span className="flex min-w-0 items-center gap-2 font-mono text-[11px] wrap-anywhere text-(--line)">
          <FileCode2 size={14} aria-hidden="true" className="shrink-0" />{file}
        </span>
        <CopyButton key={value} value={value} command={false} />
      </div>
      <pre key={file} tabIndex={0} aria-label={file}
        className="m-0 min-h-0 flex-1 overflow-auto p-4 font-mono text-[12px] leading-[1.65] focus-visible:-outline-offset-2 max-[741px]:flex-none max-[741px]:whitespace-pre-wrap max-[741px]:wrap-anywhere max-[541px]:p-3">
        <code>{value.split(tokens).map((part, index) => index % 2 === 0
          ? part
          : <span key={index} className={color(part)}>{part}</span>)}</code>
      </pre>
    </div>
  );
}
