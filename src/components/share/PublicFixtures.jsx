import React from 'react';
import { getOversDisplay } from '@/lib/scorecardText';

// Read-only fixtures and results for a shared tournament link.
export default function PublicFixtures({ tournamentMatches = [], matches = [], innings = [], teams = [] }) {
  const teamsMap = Object.fromEntries(teams.map((t) => [t.id, t]));
  const matchesMap = Object.fromEntries(matches.map((m) => [m.id, m]));

  const rows = [...tournamentMatches]
    .sort((a, b) => (a.round ?? 0) - (b.round ?? 0) || (a.match_index ?? 0) - (b.match_index ?? 0))
    .map((tm) => {
      const match = matchesMap[tm.match_id];
      const played = innings
        .filter((i) => i.match_id === tm.match_id && !i.is_super_over)
        .sort((a, b) => (a.innings_number ?? 0) - (b.innings_number ?? 0));
      const latest = played[played.length - 1];
      const score = latest
        ? `${latest.total_runs ?? 0}/${latest.total_wickets ?? 0} (${getOversDisplay(latest.total_balls)} ov)`
        : '';

      const live = match?.status === 'live' || match?.status === 'innings_break';
      const done = match?.status === 'completed';
      const outcome = live
        ? `Live${score ? ` · ${score}` : ''}`
        : done
          ? match?.result || 'Completed'
          : tm.winner_team_id
            ? `${teamsMap[tm.winner_team_id]?.name || 'Team'} won`
            : 'To be played';

      return {
        id: tm.id,
        label: tm.stage_label || `Round ${tm.round ?? 1}`,
        team1: teamsMap[tm.team1_id]?.name || 'TBD',
        team2: teamsMap[tm.team2_id]?.name || 'TBD',
        outcome,
        live,
      };
    });

  if (rows.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50 text-xs font-semibold uppercase tracking-wide text-white">
        Fixtures &amp; results
      </div>
      <div className="divide-y divide-slate-700/30">
        {rows.map((r) => (
          <div key={r.id} className="px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[10px] uppercase tracking-wide text-slate-500 w-24 shrink-0">
              {r.label}
            </span>
            <span className="text-sm text-white flex-1 min-w-0 truncate">
              {r.team1} <span className="text-slate-500">v</span> {r.team2}
            </span>
            <span
              className={`text-[11px] shrink-0 ${r.live ? 'text-rose-400 font-semibold' : 'text-slate-400'}`}
            >
              {r.outcome}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}