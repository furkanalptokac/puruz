import { useToast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { Check, Code2, Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getApiBaseUrl } from '../../api/client';
import type { ProjectResponse } from '../../types/api';

interface EmbedCodeModalProps {
  open: boolean;
  project: ProjectResponse;
  onClose: () => void;
}

type EmbedTab = 'html' | 'react';

export function EmbedCodeModal({ open, project, onClose }: EmbedCodeModalProps) {
  const notify = useToast();
  const [tab, setTab] = useState<EmbedTab>('html');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;

    setCopied(false);
  }, [open]);

  if (!open) return null;

  const apiBaseUrl = getApiBaseUrl();

  const htmlSnippet = `<script
  src="https://your-cdn/puruz-widget.iife.js"
  data-project-key="${project.publicKey}"
  data-api-url="${apiBaseUrl}"
  defer
></script>`;

  const reactSnippet = `import { PuruzWidget } from '@puruz/react';

export function App() {
  return (
    <PuruzWidget
      projectKey="${project.publicKey}"
      apiUrl="${apiBaseUrl}"
    />
  );
}`;

  const activeSnippet = tab === 'html' ? htmlSnippet : reactSnippet;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      notify('Install snippet copied.');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }


  return (
    <Modal
        onDismiss={onClose}
        className="modal-dialog modal-dialog-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="embed-modal-title"
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon" aria-hidden="true">
              <Code2 size={18} strokeWidth={2} />
            </div>
            <div>
              <h2 id="embed-modal-title" className="modal-title">
                Install widget
              </h2>
              <p className="modal-subtitle">
                Add Pürüz to <strong>{project.name}</strong> with one script tag or React
                component.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close install dialog"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className="modal-tabs" role="tablist" aria-label="Install method">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'html'}
            className={tab === 'html' ? 'modal-tab active' : 'modal-tab'}
            onClick={() => {
              setTab('html');
              setCopied(false);
            }}
          >
            HTML &lt;script&gt;
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'react'}
            className={tab === 'react' ? 'modal-tab active' : 'modal-tab'}
            onClick={() => {
              setTab('react');
              setCopied(false);
            }}
          >
            React (@puruz/react)
          </button>
        </div>

        <div className="modal-body">
          <div className="code-card">
            <div className="code-card-bar">
              <span>{tab === 'html' ? 'index.html' : 'App.tsx'}</span>
              <button
                type="button"
                className="code-copy-btn"
                onClick={() => void handleCopy()}
                aria-label="Copy snippet"
              >
                {copied ? <Check size={14} strokeWidth={2.2} /> : <Copy size={14} strokeWidth={2} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="code-card-pre">{activeSnippet}</pre>
          </div>

          <p className="field-hint" style={{ marginTop: '12px', display: 'block' }}>
            {tab === 'html'
              ? 'Paste right before the closing </body> tag. The widget renders inside Shadow DOM so it never clashes with your CSS.'
              : 'Install @puruz/react in your React or Next.js app. Pass reporterEmail if your user is already signed in.'}
          </p>
        </div>
      </Modal>
  );
}
