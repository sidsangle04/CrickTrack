import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, CheckCircle2, ChevronDown, ChevronRight, Loader2, Wrench, XCircle } from 'lucide-react';

const STATUS_TEXT = {
  pending: 'Working...',
  running: 'Working...',
  in_progress: 'Working...',
  completed: 'Done',
  success: 'Done',
  failed: 'Failed',
  error: 'Failed',
};

const isFailed = (tc) =>
  tc.status === 'failed' ||
  tc.status === 'error' ||
  /error|failed/i.test(String(tc.results || ''));

const pretty = (raw) => {
  if (raw == null || raw === '') return '';
  if (typeof raw === 'object') return JSON.stringify(raw, null, 2);
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return String(raw);
  }
};

const ToolCallRow = ({ toolCall }) => {
  const [open, setOpen] = useState(false);
  const proj = toolCall.display_projection || {};
  const hide = proj.hide_details && proj.details_redacted;
  const failed = isFailed(toolCall);
  const working = ['pending', 'running', 'in_progress'].includes(toolCall.status);
  const label = hide
    ? working
      ? proj.active_label || 'Working...'
      : failed
      ? proj.error_label || 'Failed'
      : proj.label || 'Done'
    : STATUS_TEXT[toolCall.status] || toolCall.status || 'Done';

  return (
    <div className="mt-2 text-xs">
      <button
        type="button"
        onClick={() => !hide && setOpen((v) => !v)}
        className={`flex items-center gap-1.5 text-slate-400 ${hide ? '' : 'hover:text-slate-200'}`}
        aria-label={hide ? label : `Toggle details for ${toolCall.name}`}
      >
        {working ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : failed ? (
          <XCircle className="w-3.5 h-3.5 text-rose-400" />
        ) : (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
        )}
        {!hide && <Wrench className="w-3 h-3" />}
        <span>{hide ? label : `${String(toolCall.name || 'tool').replace(/_/g, ' ')} · ${label}`}</span>
        {!hide && (open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />)}
      </button>
      {!hide && open && (
        <div className="mt-2 space-y-2 rounded-lg bg-slate-900/70 border border-slate-700/60 p-2.5">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-1">Parameters</p>
            <pre className="text-[11px] text-slate-300 whitespace-pre-wrap break-words">
              {pretty(toolCall.arguments_string) || '—'}
            </pre>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-1">Result</p>
            <pre className="text-[11px] text-slate-300 whitespace-pre-wrap break-words max-h-60 overflow-y-auto">
              {pretty(toolCall.results) || '—'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-emerald-500 text-slate-900 px-4 py-2.5 text-sm whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start gap-2.5">
      <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
        <Bot className="w-4 h-4 text-emerald-400" />
      </div>
      <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-slate-800/80 border border-slate-700/50 px-4 py-2.5">
        {message.content ? (
          <ReactMarkdown
            className="text-sm text-slate-200 prose prose-sm prose-invert max-w-none [&_p]:my-1.5 [&_ul]:my-1.5 [&_ol]:my-1.5 [&_li]:my-0.5 [&_a]:text-emerald-400 [&_a]:underline [&_h1]:text-base [&_h2]:text-base [&_h3]:text-sm [&_strong]:text-white [&_code]:text-emerald-300"
            components={{
              a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
            }}
          >
            {message.content}
          </ReactMarkdown>
        ) : (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            Thinking...
          </div>
        )}
        {message.tool_calls?.map((toolCall, idx) => (
          <ToolCallRow key={idx} toolCall={toolCall} />
        ))}
      </div>
    </div>
  );
}