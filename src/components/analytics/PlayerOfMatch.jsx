import React, { useMemo } from 'react';
import { Award, Crown } from 'lucide-react';
import { computePlayerRatings } from '@/lib/mvpRating';

export { computePlayerRatings };

export default function PlayerOfMatch({ innings, batterInnings, bowlerInnings, deliveries, playersMap, teamsMap }) {
  const ranked = useMemo(() => computePlayerRatings({ innings, batterInnings, bowlerInnings, deliveries }), [innings, batterInnings, bowlerInnings, deliveries]);

  if (ranked.length === 0) return null;

  const winner = ranked[0];
  const p = (id) => playersMap[id]?.name || 'Unknown';
  const t = (id) => teamsMap[id]?.name || 'Team';

  const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);

  return (
    <div className="bg-slate-800/50 rounded-2xl p-5 border border-slate-700/50">
      <div className="flex items-center gap-2 mb-4">
        <Crown className="w-5 h-5 text-amber-400" />
        <h2 className="text-lg font-bold text-white">Player of the Match</h2>
      </div>

      {/* Winner card */}
      <div className="bg-gradient-to-r from-amber-500/20 to-amber-600/10 rounded-xl p-4 border border-amber-500/40 mb-4 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30 shrink-0">
          <Award className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-white font-bold text-lg truncate">{p(winner.player_id)}</div>
          <div className="text-xs text-amber-300/80">{t(winner.team_id)}</div>
          <div className="text-xs text-slate-400 mt-1">
            Bat {fmt(winner.batting)} · Bowl {fmt(winner.bowling)} · Field {fmt(winner.fielding)}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-3xl font-black text-amber-400 leading-none">{fmt(winner.total)}</div>
          <div className="text-[10px] text-amber-300/70 uppercase tracking-wider mt-1">Rating</div>
        </div>
      </div>

      {/* Ranked table */}
      <div className="space-y-1">
        {ranked.slice(0, 5).map((r, idx) => (
          <div key={r.player_id} className="flex items-center gap-3 text-xs py-1.5 px-2 rounded-lg hover:bg-slate-700/30">
            <span className={`w-5 text-center font-bold ${idx === 0 ? 'text-amber-400' : 'text-slate-500'}`}>{idx + 1}</span>
            <span className="flex-1 text-white font-medium truncate">{p(r.player_id)}</span>
            <span className="text-slate-400 w-14 text-right">{fmt(r.batting)}</span>
            <span className="text-slate-400 w-14 text-right">{fmt(r.bowling)}</span>
            <span className="text-slate-400 w-14 text-right">{fmt(r.fielding)}</span>
            <span className="text-white font-bold w-16 text-right">{fmt(r.total)}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 text-[10px] text-slate-500 mt-2 px-2">
        <span className="w-5" />
        <span className="flex-1">Player</span>
        <span className="w-14 text-right">Bat</span>
        <span className="w-14 text-right">Bowl</span>
        <span className="w-14 text-right">Field</span>
        <span className="w-16 text-right">Total</span>
      </div>
    </div>
  );
}