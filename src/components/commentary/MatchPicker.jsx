import React from 'react';
import { format } from 'date-fns';
import { Calendar, ChevronRight, Loader2, MapPin, Radio } from 'lucide-react';

const STATUS_STYLES = {
  live: 'bg-red-500/20 text-red-400',
  super_over: 'bg-red-500/20 text-red-400',
  innings_break: 'bg-amber-500/20 text-amber-400',
  completed: 'bg-emerald-500/20 text-emerald-400',
  setup: 'bg-slate-500/20 text-slate-400',
  abandoned: 'bg-slate-500/20 text-slate-400',
};

const STATUS_LABELS = {
  live: 'LIVE',
  super_over: 'SUPER OVER',
  innings_break: 'Innings break',
  completed: 'Completed',
  setup: 'Upcoming',
  abandoned: 'Abandoned',
};

const teamScore = (innings, matchId, teamId) => {
  const own = innings.filter((i) => i.match_id === matchId && i.batting_team_id === teamId && !i.is_super_over);
  if (!own.length) return '';
  const inn = own.reduce((a, b) => ((b.innings_number || 0) > (a.innings_number || 0) ? b : a));
  const balls = inn.total_balls || Math.round((inn.total_overs || 0) * 6);
  const runs = inn.total_runs || 0;
  const wickets = inn.total_wickets || 0;
  const score = wickets >= 10 ? `${runs}` : `${runs}/${wickets}`;
  return balls > 0 ? `${score} (${Math.floor(balls / 6)}.${balls % 6})` : score;
};

export default function MatchPicker({ matches, teamsMap, innings, loading, activeMatchId, onSelect }) {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
      </div>
    );
  }

  if (!matches.length) {
    return (
      <div className="text-center px-6 py-12">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-slate-800 flex items-center justify-center">
          <Radio className="w-7 h-7 text-slate-600" />
        </div>
        <h3 className="text-sm font-semibold text-white mb-1">No matches yet</h3>
        <p className="text-xs text-slate-400">Start a match in Matches and it will appear here for live commentary.</p>
      </div>
    );
  }

  return (
    <div className="p-3 space-y-2 overflow-y-auto h-full">
      {matches.map((match) => {
        const t1 = teamsMap[match.team1_id];
        const t2 = teamsMap[match.team2_id];
        const active = match.id === activeMatchId;
        const live = ['live', 'super_over', 'innings_break'].includes(match.status);
        const s1 = teamScore(innings, match.id, match.team1_id);
        const s2 = teamScore(innings, match.id, match.team2_id);
        return (
          <button
            key={match.id}
            type="button"
            onClick={() => onSelect(match)}
            className={`w-full text-left rounded-xl border px-3.5 py-3 transition-colors ${
              active
                ? 'bg-emerald-500/15 border-emerald-500/40'
                : 'bg-slate-800/40 border-slate-700/50 hover:bg-slate-800/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="flex items-center gap-2 text-[11px] text-slate-400 min-w-0">
                <Calendar className="w-3 h-3 shrink-0" />
                <span className="truncate">{match.date ? format(new Date(match.date), 'MMM d') : 'TBD'}</span>
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{match.venue || 'TBD'}</span>
              </span>
              <span
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                  STATUS_STYLES[match.status] || STATUS_STYLES.setup
                }`}
              >
                {live && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
                {STATUS_LABELS[match.status] || match.status}
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white truncate">{t1?.name || 'Team 1'}</span>
                {s1 && <span className="text-xs text-slate-300 tabular-nums shrink-0">{s1}</span>}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white truncate">{t2?.name || 'Team 2'}</span>
                {s2 && <span className="text-xs text-slate-300 tabular-nums shrink-0">{s2}</span>}
              </div>
            </div>
            <div className="mt-2 flex items-center justify-end text-[11px] text-emerald-400 font-medium">
              Commentary <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </button>
        );
      })}
    </div>
  );
}