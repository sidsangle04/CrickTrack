import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { getOversDisplay } from '@/lib/scorecardText';

// Read-only fixtures and results for a shared tournament link. Every match that
// has been played (or is being played) opens on its own page.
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

      // A match in progress opens the live view; a finished one opens the scorecard.
      const href =
        match && match.status !== 'setup'
          ? live
            ? `/LiveMatch?matchId=${tm.match_id}`
            : `/SharedScorecard?matchId=${tm.match_id}`
          : '';

      return {
        id: tm.id,
        label: tm.stage_label || `Round ${tm.round ?? 1}`,
        team1: teamsMap[tm.team1_id]?.name || 'TBD',
        team2: teamsMap[tm.team2_id]?.name || 'TBD',
        outcome,
        live,
        href,
      };
    });

  if (rows.length === 0) return null;

  const rowClass = 'px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1';
  const body = (r) => (
    <>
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
      {r.href && <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />}
    </>
  );

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50 flex items-baseline gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-white">
          Fixtures &amp; results
        </span>
        <span className="text-[10px] text-slate-500 ml-auto">Tap a match for its scorecard</span>
      </div>
      <div className="divide-y divide-slate-700/30">
        {rows.map((r) =>
          r.href ? (
            <Link key={r.id} to={r.href} className={`${rowClass} hover:bg-slate-700/30 transition-colors`}>
              {body(r)}
            </Link>
          ) : (
            <div key={r.id} className={rowClass}>
              {body(r)}
            </div>
          )
        )}
      </div>
    </div>
  );
}