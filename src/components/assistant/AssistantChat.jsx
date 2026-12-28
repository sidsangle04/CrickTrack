import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import MessageBubble from '@/components/assistant/MessageBubble';

export default function AssistantChat({ messages = [], sending, onSend, error, suggestions = [], onSuggestion }) {
  const [text, setText] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const submit = () => {
    const value = text.trim();
    if (!value || sending) return;
    setText('');
    onSend(value);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const last = messages[messages.length - 1];
  const awaitingReply = sending && last?.role === 'user';

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-4">
        {messages.map((m, idx) => (
          <MessageBubble key={m.id || idx} message={m} />
        ))}
        {awaitingReply && (
          <div className="flex justify-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
            </div>
            <div className="rounded-2xl rounded-bl-md bg-slate-800/80 border border-slate-700/50 px-4 py-2.5 text-sm text-slate-400">
              Thinking...
            </div>
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-slate-700/50 bg-slate-900/60 p-3 sm:p-4">
        {suggestions.length > 0 && onSuggestion && (
          <div className="flex gap-1.5 overflow-x-auto pb-2 mb-1 -mx-1 px-1">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                disabled={sending}
                onClick={() => onSuggestion(s)}
                className="shrink-0 whitespace-nowrap rounded-full border border-slate-700/60 bg-slate-800/70 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:border-emerald-500/40 disabled:opacity-40 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Ask about CrickTrack or your cricket..."
            className="flex-1 resize-none rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 max-h-32"
            disabled={sending}
            aria-label="Message the assistant"
          />
          <button
            type="button"
            onClick={submit}
            disabled={sending || !text.trim()}
            aria-label="Send message"
            className="h-11 w-11 shrink-0 rounded-xl bg-emerald-500 text-slate-900 flex items-center justify-center hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          The assistant is read-only and never changes your records. Press Enter to send, Shift+Enter for a new line.
        </p>
      </div>
    </div>
  );
}