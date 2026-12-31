import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Radio } from 'lucide-react';
import TeamBadge from './TeamBadge';
import { matchScorecards } from '@/lib/publicMatchSummary';

// The match being played right now, on the tournament's own page: both scores
// and a way straight into the interactive live scorecard.
export default function PublicLiveMatchCard({ fixture, match, innings = [], teamsMap = {} }) {
  if (!match) return null;
  const cards = matchScorecards(match, innings, teamsMap);
  const team1 = teamsMap[match.team1_id];
  const team2 = teamsMap[match.team2_id];
  const breakTime = match.status === 'innings_break';

  const side = (team, id) => {
    const card = [...cards].reverse().find((c) => c.teamId === id);
    return (
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <TeamBadge team={team} size="lg" />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white truncate">{team?.name || 'Team'}</div>
          {card ? (
            <div className="text-lg font-black text-white leading-tight tabular-nums">
              {card.score}
              <span className="ml-1.5 text-[11px] font-medium text-slate-400">({card.overs} ov)</span>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Yet to bat</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-rose-500/40 bg-gradient-to-br from-rose-500/15 via-slate-800/60 to-slate-800/60 overflow-hidden">
      <div className="px-4 py-2.5 flex items-center gap-2 border-b border-slate-700/40">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-rose-400">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          {breakTime ? 'Innings break' : 'Live now'}
        </span>
        <span className="ml-auto text-[10px] uppercase tracking-wide text-slate-400 truncate">
          {fixture?.stage_label || 'Match in progress'}
        </span>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-3">
          {side(team1, match.team1_id)}
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest shrink-0">vs</span>
          {side(team2, match.team2_id)}
        </div>

        {match.result && <p className="mt-3 text-xs text-emerald-400 font-medium">{match.result}</p>}

        <Link
          to={`/LiveMatch?matchId=${match.id}`}
          className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-900 hover:bg-emerald-400 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Radio className="w-4 h-4" />
            Watch live scorecard
          </span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}