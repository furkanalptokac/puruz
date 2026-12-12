import { useI18n, type Messages, type MessageKey } from '../i18n';
import { CheckCircle2 } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

type ToastText = MessageKey | ((messages: Messages) => string);

const NotifyContext = createContext<((text: ToastText) => void) | null>(null);
const MessageContext = createContext<{ text: ToastText } | null>(null);

export function useToast() {
  const notify = useContext(NotifyContext);
  if (!notify) throw new Error('useToast requires ToastProvider');
  return notify;
}

export function ToastRegion() {
  const { messages } = useI18n();
  const message = useContext(MessageContext);
  return (
    <div
      className="pointer-events-none fixed right-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-20 max-w-[min(360px,calc(100vw-32px))] [body:has(dialog[open])_#root>&]:hidden"
      role="status"
      aria-atomic="true"
    >
      {message && (
        <div className="flex items-center gap-2.5 rounded-lg border border-(--border-hover) bg-(--surface-elevated) px-4 py-3 text-[14px] text-content shadow-(--shadow-card)">
          <CheckCircle2 className="flex-none text-(--success)" size={17} aria-hidden="true" />
          {typeof message.text === 'function' ? message.text(messages) : messages[message.text]}
        </div>
      )}
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: ToastText } | null>(null);
  const notify = useCallback((text: ToastText) => setMessage({ text }), []);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);
  return (
    <NotifyContext.Provider value={notify}>
      <MessageContext.Provider value={message}>
        {children}
        <ToastRegion />
      </MessageContext.Provider>
    </NotifyContext.Provider>
  );
}
