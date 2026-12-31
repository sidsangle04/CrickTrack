import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Loader2, Trophy, Lock } from 'lucide-react';
import { buildTournamentStats } from '@/lib/tournamentStats';
import StatTile from '@/components/tournament/stats/StatTile';
import PublicFixtures from '@/components/share/PublicFixtures';
import PublicStandings from '@/components/share/PublicStandings';
import PublicLiveMatchCard from '@/components/share/PublicLiveMatchCard';
import TopPerformerCards from '@/components/share/TopPerformerCards';
import PublicTeams from '@/components/share/PublicTeams';
import RoadToFinal from '@/components/tournament/RoadToFinal';
import { deriveTournamentView } from '@/lib/tournamentView';
import { isLiveMatch } from '@/lib/publicMatchSummary';
import PagePdfButton from '@/components/PagePdfButton';
import { Flag, TrendingUp, Target, Timer, Flame, Zap, Award, Crosshair, RefreshCw } from 'lucide-react';

const FORMAT_LABEL = {
  knockout: 'Knockout',
  league_knockout: 'League + Knockout',
  league_playoffs: 'League + Playoffs',
  league_qualifiers: 'League + Qualifiers',
};

const LOGO = 'https://media.base44.com/images/public/69cd6e7dda99287bd2ab65f2/c49e9414c_CrickTrackLogo.png';

const Shell = ({ children }) => (
  <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
    <header className="border-b border-slate-700/50 bg-slate-900/70 backdrop-blur-xl">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <a href="https://cricktrack.com" className="flex items-center gap-2 min-w-0">
          <img src={LOGO} alt="CrickTrack" className="h-9 w-auto rounded-lg bg-white p-1 shrink-0" />
          <span className="text-base font-bold text-white tracking-tight truncate">CrickTrack</span>
        </a>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
            Tournament statistics
          </span>
          <PagePdfButton filename="tournament-statistics" />
        </div>
      </div>
    </header>
    <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
    <footer className="max-w-5xl mx-auto px-4 pb-10">
      <a
        href="https://cricktrack.com"
        className="block rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center hover:bg-emerald-500/15 transition-colors"
      >
        <span className="block text-sm font-semibold text-emerald-400">Run your own tournaments on CrickTrack</span>
        <span className="block text-xs text-slate-400 mt-1">Ball-by-ball scoring, automatic statistics and shareable scorecards</span>
      </a>
    </footer>
  </div>
);

const Notice = ({ title, message, action }) => (
  <Shell>
    <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-8 text-center">
      <Lock className="w-8 h-8 text-slate-500 mx-auto mb-3" />
      <h1 className="text-lg font-bold text-white mb-2">{title}</h1>
      <p className="text-sm text-slate-400">{message}</p>
      {action}
    </div>
  </Shell>
);

const Table = ({ title, head, rows }) => (
  <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 overflow-hidden">
    <div className="px-4 py-3 border-b border-slate-700/50 text-xs font-semibold uppercase tracking-wide text-white">
      {title}
    </div>
    {rows.length === 0 ? (
      <div className="py-8 text-center text-sm text-slate-500">Nothing recorded yet</div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-xs min-w-[520px]">
          <thead>
            <tr className="text-slate-400 border-b border-slate-700/50">
              {head.map((h, i) => (
                <th key={h} className={`px-3 py-2 font-medium ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-slate-700/30">
                {r.map((c, j) => (
                  <td
                    key={j}
                    className={`px-3 py-2 ${j === 0 ? 'text-white font-medium' : 'text-right text-slate-300 tabular-nums'}`}
                  >
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

export default function SharedTournament() {
  const urlParams = new URLSearchParams(window.location.search);
  const tournamentId = urlParams.get('tournamentId') || urlParams.get('id');

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['public-tournament', tournamentId],
    queryFn: async () => {
      const res = await base44.functions.invoke('getPublicTournamentStats', {
        tournament_id: tournamentId,
      });
      return res.data;
    },
    enabled: !!tournamentId,
    // A dropped connection must not blank the page: retry, and keep showing the
    // figures already loaded until a later refresh succeeds.
    retry: 2,
    // Keeps the page live for spectators while matches are being scored.
    staleTime: 0,
    refetchInterval: 10000,
    refetchIntervalInBackground: true,
  });

  if (!tournamentId) {
    return <Notice title="No tournament selected" message="This link is missing its tournament reference." />;
  }

  if (isLoading) {
    return (
      <Shell>
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      </Shell>
    );
  }

  if (isError && !data) {
    const missing = error?.response?.status === 404;
    return (
      <Notice
        title={missing ? 'Tournament not found' : 'Could not load this tournament'}
        message={
          missing
            ? 'This link does not point to a tournament that still exists.'
            : 'The connection dropped. The tournament is still there, so try again.'
        }
        action={
          missing ? null : (
            <button
              onClick={() => refetch()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-emerald-400"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Try again
            </button>
          )
        }
      />
    );
  }

  if (!data?.tournament) {
    return (
      <Notice
        title="Tournament not found"
        message="The link may be incomplete, or the tournament is no longer available."
      />
    );
  }

  const stats = buildTournamentStats({
    tournament: data.tournament,
    tournamentMatches: data.tournamentMatches || [],
    matches: data.matches || [],
    innings: data.innings || [],
    batterInnings: data.batterInnings || [],
    bowlerInnings: data.bowlerInnings || [],
    partnerships: data.partnerships || [],
    teams: data.teams || [],
    players: data.players || [],
  });

  const { overview, batting, bowling, fielding, records } = stats;

  // The same standings and bracket derivation the tournament window uses, so a
  // spectator sees exactly the same table and road to the final.
  const teamsMap = Object.fromEntries((data.teams || []).map((t) => [t.id, t]));
  const matchesMap = Object.fromEntries((data.matches || []).map((m) => [m.id, m]));
  const inningsByMatch = (data.innings || []).reduce((a, i) => {
    (a[i.match_id] = a[i.match_id] || []).push(i);
    return a;
  }, {});
  const derived = deriveTournamentView({
    tournament: data.tournament,
    tournamentMatches: data.tournamentMatches || [],
    matchesMap,
    inningsByMatch,
    teamsMap,
  });

  // Matches being played right now, paired with their fixture for the stage label.
  const liveFixtures = (data.tournamentMatches || [])
    .map((tm) => ({ fixture: tm, match: matchesMap[tm.match_id] }))
    .filter((x) => x.match && isLiveMatch(x.match));

  const champion = data.tournament.champion_team_id
    ? teamsMap[data.tournament.champion_team_id]?.name
    : '';

  return (
    <Shell>
      <div className="mb-6">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold text-white min-w-0">{data.tournament.name}</h1>
          <Link
            to="/PublicTournaments"
            className="shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:text-white"
          >
            Browse tournaments
          </Link>
        </div>
        <p className="text-sm text-slate-400 mt-1">
          {FORMAT_LABEL[data.tournament.format] || 'Knockout'} · {data.teams?.length || 0} teams
          <span className="mx-1.5 text-slate-600">·</span>
          {overview.matches} completed {overview.matches === 1 ? 'match' : 'matches'}
          {liveFixtures.length > 0 ? ` · ${liveFixtures.length} in progress` : ''}
        </p>
        {champion && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 px-2 py-1 text-xs font-semibold text-amber-300">
            <Trophy className="w-3.5 h-3.5" />
            Champion: {champion}
          </p>
        )}
        <p className="text-[11px] text-slate-500 mt-1">
          Updates automatically while matches are in play · view only
        </p>
      </div>

      {liveFixtures.length > 0 && (
        <div className="space-y-3 mb-5">
          {liveFixtures.map(({ fixture, match }) => (
            <PublicLiveMatchCard
              key={match.id}
              fixture={fixture}
              match={match}
              innings={data.innings || []}
              teamsMap={teamsMap}
            />
          ))}
        </div>
      )}

      <div className="mb-5">
        <TopPerformerCards
          batting={batting}
          bowling={bowling}
          fielding={fielding}
          mvp={stats.mvp || []}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatTile icon={Flag} label="Matches" value={overview.matches} accent="emerald" />
        <StatTile icon={TrendingUp} label="Runs" value={overview.runs} accent="cyan" />
        <StatTile icon={Target} label="Wickets" value={overview.wickets} accent="rose" />
        <StatTile icon={Timer} label="Overs" value={overview.overs} accent="slate" />
        <StatTile icon={Flame} label="Sixes" value={overview.sixes} accent="amber" />
        <StatTile icon={Zap} label="Fours" value={overview.fours} accent="cyan" />
        <StatTile
          icon={Award}
          label="Highest team score"
          value={overview.highest_team_score?.value || '—'}
          sub={overview.highest_team_score?.team}
          accent="emerald"
        />
        <StatTile
          icon={Crosshair}
          label="Best bowling"
          value={overview.best_bowling?.value || '—'}
          sub={overview.best_bowling?.name}
          accent="rose"
        />
      </div>

      <div className="space-y-5">
        <PublicTeams teams={stats.teams || []} />
        <PublicFixtures
          tournamentMatches={data.tournamentMatches || []}
          matches={data.matches || []}
          innings={data.innings || []}
          teams={data.teams || []}
          knockout={derived.knockout}
        />
        {derived.standings?.length > 0 && (
          <PublicStandings
            standings={derived.standings}
            teamsMap={teamsMap}
            qualifyPlaces={derived.format === 'league_playoffs' ? 3 : derived.format === 'league_knockout' ? data.tournament.knockout_teams || 4 : 4}
          />
        )}
        {derived.format === 'league_qualifiers' && derived.knockout && (
          <RoadToFinal
            teamsMap={teamsMap}
            matchesMap={matchesMap}
            seeds={derived.standings.slice(0, 4).map((s) => s.id)}
            matches={[1, 2, 3, 4].map((r) => derived.knockout.state[r]?.[0] || {})}
          />
        )}
        <Table
          title="Leading run scorers"
          head={['Player', 'Team', 'Inn', 'Runs', 'HS', 'Avg', 'SR']}
          rows={[...batting]
            .sort((a, b) => b.runs - a.runs)
            .slice(0, 10)
            .map((p) => [p.name, p.team_name, p.innings, p.runs, p.hs_text, p.average ?? '—', p.strike_rate ?? '—'])}
        />
        <Table
          title="Leading wicket takers"
          head={['Player', 'Team', 'Overs', 'Wkts', 'Best', 'Econ']}
          rows={[...bowling]
            .sort((a, b) => b.wickets - a.wickets || b.best_sort - a.best_sort)
            .slice(0, 10)
            .map((p) => [p.name, p.team_name, p.overs, p.wickets, p.best_text, p.economy ?? '—'])}
        />
        <Table
          title="Fielding"
          head={['Player', 'Team', 'Catches', 'Run-outs', 'Stumpings', 'Total']}
          rows={[...fielding]
            .sort((a, b) => b.total - a.total)
            .slice(0, 10)
            .map((p) => [p.name, p.team_name, p.catches, p.run_outs, p.stumpings, p.total])}
        />
        <Table
          title="Tournament records"
          head={['Record', 'Value', 'Name', 'Match']}
          rows={Object.entries(records)
            .filter(([, r]) => r)
            .map(([key, r]) => [
              key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
              r.value,
              r.name,
              r.match || '—',
            ])}
        />
      </div>

      {overview.matches === 0 && (
        <p className="mt-6 flex items-center gap-2 text-xs text-slate-500">
          <Trophy className="w-4 h-4" />
          Statistics appear here once matches in this tournament are completed.
        </p>
      )}
    </Shell>
  );
}