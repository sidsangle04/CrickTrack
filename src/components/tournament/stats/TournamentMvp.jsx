import React from 'react';
import { Award, Crown, Trophy } from 'lucide-react';
import PerformanceCardButton from './PerformanceCardButton';

const fmt = (n) => (Math.round((n || 0) * 10) / 10).toFixed(1);

// Tournament MVP: the Player of the Match rating added up across every match
// the tournament produced.
export default function TournamentMvp({ rows = [], tournamentName }) {
  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 py-14 text-center px-6">
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-slate-900 flex items-center justify-center">
          <Trophy className="w-7 h-7 text-slate-600" />
        </div>
        <h3 className="text-base font-semibold text-white mb-2">No MVP yet</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          The MVP is rated from every completed match in this tournament. Finish a match and the
          standings appear here.
        </p>
      </div>
    );
  }

  const winner = rows[0];
  const ranked = rows.slice(0, 10);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-slate-800/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50 flex items-center gap-2">
        <Crown className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-semibold uppercase tracking-wide text-white">Tournament MVP</h3>
      </div>

      {/* Winner */}
      <div className="p-4">
        <div className="bg-gradient-to-r from-amber-500/20 to-amber-600/5 rounded-xl p-4 border border-amber-500/40 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30 shrink-0">
            <Award className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white font-bold text-lg truncate">{winner.name}</div>
            <div className="text-xs text-amber-300/80 truncate">{winner.team_name || '—'}</div>
            <div className="text-xs text-slate-400 mt-1">
              {winner.matches} {winner.matches === 1 ? 'match' : 'matches'} · Bat {fmt(winner.batting)} ·
              Bowl {fmt(winner.bowling)} · Field {fmt(winner.fielding)}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-3xl font-black text-amber-400 leading-none">{fmt(winner.total)}</div>
              <div className="text-[10px] text-amber-300/70 uppercase tracking-wider mt-1">Rating</div>
            </div>
            <PerformanceCardButton
              category="mvp"
              row={winner}
              rank={1}
              tournamentName={tournamentName}
            />
          </div>
        </div>
      </div>

      {/* Ranked contenders */}
      <div className="px-2 pb-2">
        {ranked.map((r, idx) => (
          <div
            key={r.player_id}
            className="flex items-center gap-3 text-xs py-1.5 px-2 rounded-lg hover:bg-slate-700/30"
          >
            <span className={`w-5 text-center font-bold ${idx === 0 ? 'text-amber-400' : 'text-slate-500'}`}>
              {idx + 1}
            </span>
            <span className="flex-1 text-white font-medium truncate">{r.name}</span>
            <span className="hidden sm:block w-24 text-slate-400 truncate text-right">{r.team_name || '—'}</span>
            <span className="w-12 text-slate-400 text-right">{fmt(r.batting)}</span>
            <span className="w-12 text-slate-400 text-right">{fmt(r.bowling)}</span>
            <span className="w-12 text-slate-400 text-right">{fmt(r.fielding)}</span>
            <span className="w-14 text-white font-bold text-right">{fmt(r.total)}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 text-[10px] text-slate-500 px-4 pb-2">
        <span className="w-5" />
        <span className="flex-1">Player</span>
        <span className="hidden sm:block w-24 text-right">Team</span>
        <span className="w-12 text-right">Bat</span>
        <span className="w-12 text-right">Bowl</span>
        <span className="w-12 text-right">Field</span>
        <span className="w-14 text-right">Rating</span>
      </div>

      <div className="px-4 py-2 text-[10px] text-slate-500 border-t border-slate-700/50">
        Rated the same way as Player of the Match, added up over every completed match: runs plus
        boundary, milestone and strike-rate points; 25 per wicket plus dot-ball and economy points;
        8 per catch or stumping and 12 per run-out.
      </div>
    </div>
  );
}