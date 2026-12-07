import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ChevronRight, Radio, Users, Pencil } from 'lucide-react';

const STATUS = {
  in_progress: { label: 'In progress', className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  completed: { label: 'Completed', className: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  setup: { label: 'Upcoming', className: 'bg-slate-700/40 text-slate-300 border-slate-600/40' },
};

const FORMAT_LABEL = {
  knockout: 'Knockout',
  league_knockout: 'League + Knockout',
  league_playoffs: 'League + Playoffs',
  league_qualifiers: 'League + Qualifiers',
};

// One tournament in the public directory: who is playing, how far it has got,
// and the latest results with a link to each scorecard.
export default function PublicTournamentCard({ tournament }) {
  const status = STATUS[tournament.status] || STATUS.setup;

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 overflow-hidden flex flex-col">
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-white leading-snug min-w-0">{tournament.name}</h3>
          <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border shrink-0 ${status.className}`}>
            {status.label}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          {FORMAT_LABEL[tournament.format] || 'Knockout'}
          <span className="mx-1.5 text-slate-600">·</span>
          <span className="inline-flex items-center gap-1">
            <Users className="w-3 h-3" />
            {tournament.num_teams || 0} teams
          </span>
          {tournament.fixtures_total > 0 && (
            <>
              <span className="mx-1.5 text-slate-600">·</span>
              {tournament.fixtures_played}/{tournament.fixtures_total} played
            </>
          )}
        </p>
        {tournament.champion && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 px-2 py-1 text-xs font-semibold text-amber-300">
            <Trophy className="w-3.5 h-3.5" />
            Champion: {tournament.champion}
          </p>
        )}
        {tournament.live_count > 0 && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            {tournament.live_count} match{tournament.live_count === 1 ? '' : 'es'} live now
          </p>
        )}
      </div>

      {tournament.results.length > 0 && (
        <div className="border-t border-slate-700/40 divide-y divide-slate-700/30">
          {tournament.results.map((r) => (
            <Link
              key={r.match_id}
              to={`/SharedScorecard?matchId=${r.match_id}`}
              className="px-4 py-2 flex items-center gap-2 hover:bg-slate-700/30 transition-colors"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-xs text-white truncate">
                  {r.team1} <span className="text-slate-500">v</span> {r.team2}
                </span>
                <span className="block text-[11px] text-slate-400 truncate">{r.result || 'Completed'}</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </Link>
          ))}
        </div>
      )}

      {/* Only the account that created a tournament can change it: its own
          card opens the editable page, every other card the read-only view. */}
      {tournament.is_mine ? (
        <Link
          to="/Tournaments"
          className="mt-auto px-4 py-2.5 border-t border-slate-700/40 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10 transition-colors flex items-center justify-between"
        >
          <span className="inline-flex items-center gap-1.5">
            <Pencil className="w-3.5 h-3.5" />
            Yours · manage &amp; edit
          </span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      ) : (
        <Link
          to={`/SharedTournament?tournamentId=${tournament.id}`}
          className="mt-auto px-4 py-2.5 border-t border-slate-700/40 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10 transition-colors flex items-center justify-between"
        >
          View tournament, results &amp; statistics
          <ChevronRight className="w-4 h-4" />
        </Link>
      )}
    </div>
  );
}