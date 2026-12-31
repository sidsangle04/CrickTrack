import React from 'react';
import TeamBadge from './TeamBadge';

// Every team taking part in the tournament, with its record so far.
export default function PublicTeams({ teams = [] }) {
  if (!teams.length) return null;

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50 flex items-baseline gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-white">Teams</span>
        <span className="text-[10px] text-slate-500 ml-auto">{teams.length} competing</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-slate-700/30">
        {teams.map((t) => (
          <div key={t.team_id} className="flex items-center gap-3 px-4 py-3 bg-slate-800/80 min-w-0">
            <TeamBadge team={t} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-white truncate">{t.name}</div>
              <div className="text-[11px] text-slate-400">
                {t.played > 0
                  ? `${t.played} played · ${t.won} won · ${t.lost} lost`
                  : 'Yet to play'}
              </div>
            </div>
            {t.played > 0 && (
              <div className="text-right shrink-0">
                <div className="text-base font-black text-emerald-400 leading-none tabular-nums">{t.points}</div>
                <div className="text-[9px] uppercase tracking-wider text-slate-500 mt-0.5">pts</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}