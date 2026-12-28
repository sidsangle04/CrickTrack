import React from 'react';
import { Link } from 'react-router-dom';
import { Bot, MessageCircle, MessageSquare, ShieldCheck, Sparkles, UserRound } from 'lucide-react';

const APP_QUESTIONS = [
  'How do I set up an auction tournament?',
  'How do I share a tournament with spectators?',
  'How do I import a Play-Cricket PDF?',
  'What does the tournament MVP rating look at?',
];

const CRICKET_QUESTIONS = [
  'How can I improve my strike rate from my recent matches?',
  'Which of my bowlers is most economical?',
  'Where do I get out most often?',
  'Compare my top two batters this season',
];

export default function AssistantIntro({ onAsk, whatsappUrl }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center mb-4">
          <Bot className="w-7 h-7 text-emerald-400" />
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Hi, I'm the CrickTrack Assistant</h1>
        <p className="text-sm text-slate-400 mt-2 max-w-md">
          Ask me how CrickTrack works, or ask for coaching advice based on your own matches and players.
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          Read-only: I can look at your data but never change it.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-400 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Ask about the app
          </p>
          <div className="space-y-2">
            {APP_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onAsk(q)}
                className="w-full text-left text-sm text-slate-300 hover:text-white rounded-xl border border-slate-700/60 hover:border-emerald-500/40 bg-slate-900/40 px-3 py-2.5 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-cyan-400 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Ask about your cricket
          </p>
          <div className="space-y-2">
            {CRICKET_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onAsk(q)}
                className="w-full text-left text-sm text-slate-300 hover:text-white rounded-xl border border-slate-700/60 hover:border-cyan-500/40 bg-slate-900/40 px-3 py-2.5 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 hover:bg-emerald-500/15 transition-colors"
          >
            <MessageCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              <span className="block text-sm font-semibold text-emerald-400">Chat on WhatsApp</span>
              <span className="block text-xs text-slate-400">Connect your WhatsApp to talk to me there</span>
            </span>
          </a>
        )}
        <Link
          to="/Contact"
          className="flex items-center gap-3 rounded-2xl border border-slate-700/50 bg-slate-800/50 px-4 py-3 hover:bg-slate-800 transition-colors"
        >
          <UserRound className="w-5 h-5 text-slate-300 shrink-0" />
          <span>
            <span className="block text-sm font-semibold text-white">Talk to a person</span>
            <span className="block text-xs text-slate-400">Send a message to the CrickTrack team</span>
          </span>
        </Link>
      </div>

      <p className="mt-6 flex items-start gap-2 text-xs text-slate-500">
        <MessageSquare className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        On WhatsApp, the assistant answers general questions about CrickTrack and cricket. For advice based on your own data, chat with me here after signing in.
      </p>
    </div>
  );
}