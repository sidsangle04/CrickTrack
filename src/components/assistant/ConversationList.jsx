import React from 'react';
import { Loader2, MessageSquare, Plus } from 'lucide-react';

const titleOf = (c) => {
  const meta = c?.metadata || {};
  const firstUser = (c?.messages || []).find((m) => m.role === 'user');
  return meta.name || firstUser?.content?.slice(0, 60) || 'New chat';
};

const whenOf = (c) => {
  const raw = c?.updated_date || c?.created_date;
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
};

export default function ConversationList({ conversations, activeId, loading, onSelect, onNew }) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-slate-700/50">
        <button
          type="button"
          onClick={onNew}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 text-slate-900 text-sm font-semibold px-3 py-2.5 hover:bg-emerald-400 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New chat
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
          </div>
        ) : conversations.length === 0 ? (
          <p className="text-xs text-slate-500 text-center px-3 py-6">
            No conversations yet. Start a new chat to ask a question.
          </p>
        ) : (
          conversations.map((c) => {
            const active = c.id === activeId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect(c.id)}
                className={`w-full text-left rounded-xl px-3 py-2.5 transition-colors ${
                  active
                    ? 'bg-emerald-500/15 border border-emerald-500/40'
                    : 'border border-transparent hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2">
                  <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span className={`text-sm truncate ${active ? 'text-white' : 'text-slate-300'}`}>
                    {titleOf(c)}
                  </span>
                </span>
                {whenOf(c) && <span className="block pl-5 mt-0.5 text-[11px] text-slate-500">{whenOf(c)}</span>}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}