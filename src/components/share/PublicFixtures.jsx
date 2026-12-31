import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { matchScorecards, isLiveMatch } from '@/lib/publicMatchSummary';
import TeamBadge from './TeamBadge';

// Read-only fixtures and results for a shared tournament link, split so a
// spectator can tell at a glance what is finished, what is on now and what is
// still to come. Every played match opens its scorecard.
export default function PublicFixtures({ tournamentMatches = [], matches = [], innings = [], teams = [], knockout = null }) {
  const teamsMap = Object.fromEntries(teams.map((t) => [t.id, t]));
  const matchesMap = Object.fromEntries(matches.map((m) => [m.id, m]));

  const rows = [...tournamentMatches]
    .sort((a, b) => (a.round ?? 0) - (b.round ?? 0) || (a.match_index ?? 0) - (b.match_index ?? 0))
    .map((tm) => {
      const match = matchesMap[tm.match_id];
      const live = isLiveMatch(match);
      const done = match?.status === 'completed';
      const scores = matchScorecards(match, innings, teamsMap);

      // Knockout fixtures are seeded from the league table and the previous
      // round's winners, so read the resolved teams from the bracket first.
      const koRow =
        tm.stage !== 'league' && knockout?.state?.[tm.round]?.[tm.match_index]
          ? knockout.state[tm.round][tm.match_index]
          : null;
      const team1Id = koRow?.team1 || tm.team1_id || match?.team1_id || '';
      const team2Id = koRow?.team2 || tm.team2_id || match?.team2_id || '';

      const outcome = live
        ? match?.status === 'innings_break'
          ? 'Innings break'
          : 'Live now'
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
        stage: tm.stage,
        round: tm.round ?? 0,
        matchIndex: tm.match_index ?? 0,
        label: tm.stage_label || `Round ${tm.round ?? 1}`,
        team1: teamsMap[team1Id],
        team2: teamsMap[team2Id],
        scores,
        outcome,
        live,
        done,
        winnerId: koRow?.winner || match?.winner_id || tm.winner_team_id || '',
        date: match?.date || '',
        venue: match?.venue || '',
        href,
      };
    });

  if (rows.length === 0) return null;

  // Live matches are shown in the live card at the top of the page.
  const upcoming = rows.filter((r) => !r.live && !r.done);
  // Most recent first: the Final, then Qualifier 2, Eliminator, Qualifier 1
  // (or the knockout rounds in reverse), then the league matches newest round
  // and newest fixture first.
  const results = rows
    .filter((r) => r.done)
    .sort((a, b) => {
      const aKO = a.stage !== 'league';
      const bKO = b.stage !== 'league';
      if (aKO !== bKO) return aKO ? -1 : 1;
      return b.round - a.round || b.matchIndex - a.matchIndex;
    });

  const Row = ({ r }) => (
    <Link to={r.href} className="block px-4 py-3 hover:bg-slate-700/30 transition-colors">
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wide text-slate-500 shrink-0">{r.label}</span>
        <span className="text-[11px] text-slate-500 truncate">
          {[r.date, r.venue].filter(Boolean).join(' · ')}
        </span>
        <ChevronRight className="w-4 h-4 text-slate-500 shrink-0 ml-auto" />
      </div>
      <div className="mt-1.5 space-y-1">
        {[r.team1, r.team2].map((team, idx) => {
          const score = r.scores.find((s) => s.teamId === team?.id);
          const won = r.done && !!r.winnerId && r.winnerId === team?.id;
          return (
            <div key={idx} className="flex items-center gap-2 min-w-0">
              <TeamBadge team={team} />
              <span className={`text-sm truncate flex-1 ${won ? 'text-white font-semibold' : 'text-slate-200'}`}>
                {team?.name || 'TBD'}
              </span>
              {score && (
                <span className="text-sm font-semibold text-white tabular-nums shrink-0">
                  {score.score}
                  <span className="ml-1 text-[10px] font-normal text-slate-400">({score.overs})</span>
                </span>
              )}
            </div>
          );
        })}
      </div>
      {r.outcome && (
        <div className={`mt-1.5 text-[11px] ${r.done ? 'text-emerald-400 font-medium' : 'text-slate-400'}`}>
          {r.outcome}
        </div>
      )}
    </Link>
  );

  const Section = ({ title, note, list }) =>
    list.length === 0 ? null : (
      <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-700/50 flex items-baseline gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-white">{title}</span>
          {note && <span className="text-[10px] text-slate-500 ml-auto">{note}</span>}
        </div>
        <div className="divide-y divide-slate-700/30">
          {list.map((r) => (
            <Row key={r.id} r={r} />
          ))}
        </div>
      </div>
    );

  return (
    <div className="space-y-5">
      <Section title="Upcoming matches" note={`${upcoming.length} to be played`} list={upcoming} />
      <Section title="Results & scorecards" note="Tap a match for its scorecard" list={results} />
    </div>
  );
}