import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { CalendarDays, Loader2, Lock, MapPin, Radio } from 'lucide-react';
import InningsBlock from '@/components/share/InningsBlock';
import ShareLiveViewButton from '@/components/share/ShareLiveViewButton';
import { getOversDisplay } from '@/lib/scorecardText';

const LOGO = 'https://media.base44.com/images/public/69cd6e7dda99287bd2ab65f2/c49e9414c_CrickTrackLogo.png';

const Shell = ({ children }) => (
  <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
    <header className="border-b border-slate-700/50 bg-slate-900/70 backdrop-blur-xl">
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <a href="https://cricktrack.com" className="flex items-center gap-2 min-w-0">
          <img src={LOGO} alt="CrickTrack" className="h-9 w-auto rounded-lg bg-white p-1 shrink-0" />
          <span className="text-base font-bold text-white tracking-tight truncate">CrickTrack</span>
        </a>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-emerald-400 shrink-0">
          <Radio className="w-3 h-3" /> Live view
        </span>
      </div>
    </header>
    <main className="max-w-3xl mx-auto px-4 py-6">{children}</main>
    <footer className="max-w-3xl mx-auto px-4 pb-10">
      <a
        href="https://cricktrack.com"
        className="block rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center hover:bg-emerald-500/15 transition-colors"
      >
        <span className="block text-sm font-semibold text-emerald-400">Score your own matches with CrickTrack</span>
        <span className="block text-xs text-slate-400 mt-1">Ball-by-ball scoring, player analytics and shareable scorecards</span>
      </a>
    </footer>
  </div>
);

const Notice = ({ title, message }) => (
  <Shell>
    <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-8 text-center">
      <Lock className="w-8 h-8 text-slate-500 mx-auto mb-3" />
      <h1 className="text-lg font-bold text-white mb-2">{title}</h1>
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  </Shell>
);

const ballLabel = (d) => {
  if (d.is_wicket) return 'W';
  if (d.is_wide) return `${d.runs_total ?? 1}wd`;
  if (d.is_no_ball) return `${d.runs_total ?? 1}nb`;
  if (d.is_bye) return `${d.runs_total ?? 1}b`;
  if (d.is_leg_bye) return `${d.runs_total ?? 1}lb`;
  return String(d.runs_bat ?? 0);
};

const ballTone = (d) => {
  if (d.is_wicket) return 'bg-rose-500 text-white';
  if ((d.runs_bat ?? 0) >= 4) return 'bg-emerald-500 text-slate-900';
  if ((d.runs_bat ?? 0) === 0 && d.is_legal_delivery) return 'bg-slate-700 text-slate-300';
  return 'bg-slate-600 text-white';
};

const Ball = ({ d }) => (
  <span
    className={`inline-flex items-center justify-center min-w-7 h-7 px-1.5 rounded-full text-[11px] font-semibold tabular-nums ${ballTone(d)}`}
  >
    {ballLabel(d)}
  </span>
);

export default function LiveMatchView() {
  const urlParams = new URLSearchParams(window.location.search);
  const matchId = urlParams.get('matchId');

  const { data, isLoading, isError, dataUpdatedAt } = useQuery({
    queryKey: ['live-match', matchId],
    queryFn: async () => {
      const res = await base44.functions.invoke('getPublicScorecard', {
        match_id: matchId,
        live: true,
      });
      return res.data;
    },
    enabled: !!matchId,
    retry: false,
    staleTime: 0,
    // Read-only spectator page: pull the latest score every 10 seconds, even
    // while the tab sits in the background.
    refetchInterval: 10000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });

  const updatedAt = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '';

  if (!matchId) {
    return <Notice title="No match selected" message="This live link is missing its match reference." />;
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

  if (isError || !data?.match) {
    return (
      <Notice
        title="Live view unavailable"
        message="The link may be incomplete, or the match is no longer available."
      />
    );
  }

  const {
    match,
    innings = [],
    batterInnings = [],
    bowlerInnings = [],
    partnerships = [],
    teams = [],
    players = [],
    recentDeliveries = [],
    live_innings_id,
  } = data;

  const teamsMap = Object.fromEntries(teams.map((t) => [t.id, t]));
  const playersMap = Object.fromEntries(players.map((p) => [p.id, p]));

  const regular = innings
    .filter((i) => !i.is_super_over)
    .sort((a, b) => (a.innings_number ?? 0) - (b.innings_number ?? 0));
  const current = innings.find((i) => i.id === live_innings_id) || null;

  const team1 = teamsMap[match.team1_id]?.name || 'Team 1';
  const team2 = teamsMap[match.team2_id]?.name || 'Team 2';
  const battingName = current ? teamsMap[current.batting_team_id]?.name || 'Batting side' : '';

  const striker = current
    ? batterInnings.find(
        (b) => b.innings_id === current.id && b.player_id === current.current_striker_id
      )
    : null;
  const nonStriker = current
    ? batterInnings.find(
        (b) => b.innings_id === current.id && b.player_id === current.current_non_striker_id
      )
    : null;
  const bowler = current
    ? bowlerInnings.find(
        (b) => b.innings_id === current.id && b.player_id === current.current_bowler_id
      )
    : null;

  const balls = (current?.current_over_number || 0) * 6 + (current?.current_ball_in_over || 0);
  const crr = balls > 0 ? (current?.total_runs || 0) / (balls / 6) : 0;
  const runsNeeded = (current?.target || 0) - (current?.total_runs || 0);
  const maxOvers = match.overs_per_innings || 20;
  const ballsLeft = Math.max(0, maxOvers * 6 - balls);

  const inPlay = recentDeliveries.filter((d) => !d.is_voided);
  const lastOverNumber = inPlay.length ? Math.max(...inPlay.map((d) => d.over_number ?? 0)) : null;
  const thisOver = lastOverNumber === null ? [] : inPlay.filter((d) => d.over_number === lastOverNumber);
  const recent = inPlay.slice(-12);

  const dateText = match.date
    ? new Date(`${match.date}T00:00:00`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <Shell>
      <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5 mb-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mb-2">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5" />
            {dateText || 'Date not recorded'}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {match.venue || 'Venue not recorded'}
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">
          {team1} <span className="text-slate-500 font-normal">vs</span> {team2}
        </h1>

        {match.result && (
          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm font-medium text-emerald-400">
            {match.result}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">
            View only · refreshes every 10 seconds{updatedAt ? ` · updated ${updatedAt}` : ''}
          </span>
          <ShareLiveViewButton
            matchId={matchId}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700 transition-colors"
          />
        </div>
      </div>

      {current ? (
        <>
          <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-600/15 to-slate-900 p-5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[10px] uppercase tracking-widest text-emerald-400 font-semibold">
                {battingName} batting
              </span>
              {match.status === 'live' && (
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-rose-400 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" /> Live
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black text-white tabular-nums">{current.total_runs ?? 0}</span>
              <span className="text-2xl font-bold text-slate-500">/{current.total_wickets ?? 0}</span>
              <span className="text-sm text-slate-400">({getOversDisplay(balls)} ov)</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
              <span>
                CRR <span className="text-white font-semibold">{crr.toFixed(2)}</span>
              </span>
              {match.format !== 'test' && runsNeeded > 0 && ballsLeft > 0 && (
                <span>
                  Need <span className="text-white font-semibold">{runsNeeded}</span> from{' '}
                  <span className="text-white font-semibold">{ballsLeft}</span> balls
                </span>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 mt-3">
            <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-4">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-2">At the crease</p>
              {[
                { record: striker, star: true },
                { record: nonStriker, star: false },
              ]
                .filter((row) => row.record)
                .map(({ record, star }, i) => (
                  <div key={`${record.player_id}-${i}`} className="flex items-center justify-between gap-2 py-1">
                    <span className="text-sm text-white truncate">
                      {playersMap[record.player_id]?.name || 'Batter'}
                      {star && <span className="text-emerald-400"> *</span>}
                    </span>
                    <span className="text-xs text-slate-300 tabular-nums shrink-0">
                      {record.runs ?? 0} ({record.balls_faced ?? 0})
                    </span>
                  </div>
                ))}
              {!striker && !nonStriker && <p className="text-xs text-slate-500">New batter coming in.</p>}
            </div>

            <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-4">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-2">Bowling</p>
              {bowler ? (
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="text-sm text-white truncate">
                    {playersMap[bowler.player_id]?.name || 'Bowler'}
                  </span>
                  <span className="text-xs text-slate-300 tabular-nums shrink-0">
                    {getOversDisplay(bowler.balls)}-{bowler.maidens || 0}-{bowler.runs_conceded ?? 0}-
                    {bowler.wickets ?? 0}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Waiting for the first ball.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-4 mt-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">This over</p>
              <p className="text-[10px] uppercase tracking-widest text-slate-500">Recent balls</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {thisOver.length ? (
                thisOver.map((d, i) => <Ball key={`over-${i}`} d={d} />)
              ) : (
                <span className="text-xs text-slate-500">Over about to start.</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-slate-700/40">
              {recent.length ? (
                recent.map((d, i) => <Ball key={`recent-${i}`} d={d} />)
              ) : (
                <span className="text-xs text-slate-500">No balls bowled yet.</span>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-8 text-center">
          <p className="text-sm font-semibold text-white">The match has not started yet</p>
          <p className="text-xs text-slate-400 mt-1">
            This page refreshes itself — the live score appears as soon as the first ball is bowled.
          </p>
        </div>
      )}

      {regular.length > 0 && (
        <div className="mt-6 space-y-6">
          {regular.map((inn) => (
            <InningsBlock
              key={inn.id}
              innings={inn}
              batterInnings={batterInnings}
              bowlerInnings={bowlerInnings}
              partnerships={partnerships.filter((p) => p.innings_id === inn.id)}
              playersMap={playersMap}
              teamName={teamsMap[inn.batting_team_id]?.name || 'Team'}
            />
          ))}
        </div>
      )}
    </Shell>
  );
}