import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import {
  Trophy,
  Plus,
  CalendarPlus,
  ArrowLeft,
  Loader2,
  Crown,
  Trash2,
  XCircle,
  LayoutGrid,
  BarChart3,
  FileDown,
  Gavel,
  Users,
  Globe
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import CreateTournamentModal from '@/components/tournament/CreateTournamentModal';
import BracketView from '@/components/tournament/BracketView';
import { generateTournamentFixtures } from '@/lib/bracket';
import { deriveTournamentView } from '@/lib/tournamentView';
import { computeQualification } from '@/lib/qualification';
import LeagueView from '@/components/tournament/LeagueView';
import RoadToFinal from '@/components/tournament/RoadToFinal';
import TournamentStats from '@/components/tournament/stats/TournamentStats';
import ShareTournamentLinkButton from '@/components/share/ShareTournamentLinkButton';
import TournamentTeams from '@/components/tournament/TournamentTeams';
import AddTeamModal from '@/components/tournament/AddTeamModal';
import { useGroundShape } from '@/lib/GroundShapeContext';
import PullToRefresh from '@/components/PullToRefresh';
import { downloadFixtureSheet } from '@/lib/fixtureSheet';

export default function Tournaments() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mode } = useGroundShape();
  const modeLabel = mode === 'circular' ? 'Standard' : 'TURF';
  const [selectedId, setSelectedId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  // Inside a tournament: the bracket/league view or its statistics.
  const [view, setView] = useState('tournament');
  const [creatingFixtures, setCreatingFixtures] = useState(false);
  const [showAddTeam, setShowAddTeam] = useState(false);

  const openTournament = (id) => {
    setSelectedId(id);
    setView('tournament');
  };

  const { data: tournaments = [], isLoading, refetch: refetchTournaments } = useQuery({
    queryKey: ['tournaments', mode],
    queryFn: () => base44.entities.Tournament.list('-created_date', 50)
  });
  const { data: teams = [] } = useQuery({
    queryKey: ['teams', mode],
    queryFn: () => base44.entities.Team.list()
  });
  const { data: allMatches = [] } = useQuery({
    queryKey: ['matches'],
    queryFn: () => base44.entities.Match.list('-created_date', 100)
  });

  const modeTournaments = useMemo(
    () => tournaments.filter((t) => (t.ground_mode || 'turf') === mode),
    [tournaments, mode]
  );
  const modeTeams = useMemo(
    () => teams.filter((t) => (t.ground_mode || 'turf') === mode),
    [teams, mode]
  );

  const teamsMap = useMemo(
    () => modeTeams.reduce((a, t) => ({ ...a, [t.id]: t }), {}),
    [modeTeams]
  );
  const matchesMap = useMemo(
    () => allMatches.reduce((a, m) => ({ ...a, [m.id]: m }), {}),
    [allMatches]
  );

  const selected = modeTournaments.find((t) => t.id === selectedId);

  // Teams in the open tournament: the ones on its list, plus any added later.
  const tournamentTeams = useMemo(() => {
    if (!selected) return [];
    const ids = selected.team_ids || [];
    return modeTeams.filter(
      (t) => ids.includes(t.id) || t.tournament_id === selected.id
    );
  }, [modeTeams, selected]);

  const refreshAfterTeamAdded = () => {
    queryClient.invalidateQueries(['tournaments']);
    queryClient.invalidateQueries(['teams', mode]);
    queryClient.invalidateQueries(['tournament-matches', selectedId]);
    queryClient.invalidateQueries(['players']);
  };

  const { data: tmMatches = [], isLoading: tmLoading } = useQuery({
    queryKey: ['tournament-matches', selectedId],
    queryFn: () =>
      selectedId
        ? base44.entities.TournamentMatch.filter({ tournament_id: selectedId })
        : [],
    enabled: !!selectedId
  });

  const leagueMatchIds = useMemo(
    () =>
      tmMatches
        .filter((m) => m.stage === 'league' && m.match_id)
        .map((m) => m.match_id),
    [tmMatches]
  );

  const { data: leagueInnings = [] } = useQuery({
    queryKey: ['tournament-league-innings', selectedId, leagueMatchIds.join(',')],
    queryFn: () =>
      leagueMatchIds.length
        ? base44.entities.Innings.filter({ match_id: { $in: leagueMatchIds } })
        : [],
    enabled: leagueMatchIds.length > 0
  });

  const inningsByMatch = useMemo(
    () =>
      leagueInnings.reduce((a, inn) => {
        (a[inn.match_id] = a[inn.match_id] || []).push(inn);
        return a;
      }, {}),
    [leagueInnings]
  );

  const derived = useMemo(() => {
    if (!tmMatches.length) return null;
    return deriveTournamentView({
      tournament: selected,
      tournamentMatches: tmMatches,
      matchesMap,
      inningsByMatch,
      teamsMap
    });
  }, [tmMatches, matchesMap, selected, inningsByMatch, teamsMap]);

  // Lock the league table once every league fixture is decided: the snapshot
  // stays on the tournament so the table stops moving while knockout games and
  // individual stats keep updating. If a league result is reopened, the
  // snapshot is dropped so the table can move again.
  const freezeRef = useRef('');
  useEffect(() => {
    if (!derived || !selected || !Array.isArray(derived.standings)) return;
    const complete = derived.leagueComplete;
    const hasSnapshot =
      Array.isArray(selected.final_standings) && selected.final_standings.length > 0;
    if (complete && !hasSnapshot) {
      const snapshot = derived.standings.map((s) => ({
        id: s.id,
        p: s.p,
        w: s.w,
        l: s.l,
        nr: s.nr,
        pts: s.pts,
        runsFor: s.runsFor,
        oversFor: s.oversFor,
        runsAgainst: s.runsAgainst,
        oversAgainst: s.oversAgainst,
        nrr: s.nrr
      }));
      const key = `${selected.id}|freeze|${JSON.stringify(snapshot)}`;
      if (freezeRef.current === key) return;
      freezeRef.current = key;
      base44.entities.Tournament
        .update(selected.id, { final_standings: snapshot })
        .then(() => queryClient.invalidateQueries(['tournaments']));
    } else if (!complete && hasSnapshot) {
      const key = `${selected.id}|unfreeze`;
      if (freezeRef.current === key) return;
      freezeRef.current = key;
      base44.entities.Tournament
        .update(selected.id, { final_standings: [] })
        .then(() => queryClient.invalidateQueries(['tournaments']));
    }
  }, [derived, selected, queryClient]);

  // Write the resolved knockout teams (seeded from the league table and the
  // previous round's winners) back onto the fixtures, so every match carries
  // its real teams instead of staying blank/TBD.
  const syncRef = useRef('');
  useEffect(() => {
    if (!derived?.knockout?.state || !selectedId) return;
    const updates = [];
    Object.entries(derived.knockout.state).forEach(([round, rowMap]) => {
      Object.entries(rowMap).forEach(([idx, row]) => {
        const tm = tmMatches.find(
          (m) =>
            m.stage !== 'league' &&
            m.round === Number(round) &&
            m.match_index === Number(idx)
        );
        if (!tm) return;
        const team1 = row.team1 || '';
        const team2 = row.team2 || '';
        const linked = tm.match_id ? matchesMap[tm.match_id] : null;
        const status = linked
          ? linked.status === 'completed'
            ? 'completed'
            : ['live', 'innings_break', 'super_over'].includes(linked.status)
            ? 'in_progress'
            : linked.status === 'setup'
            ? 'scheduled'
            : 'in_progress'
          : tm.winner_team_id
          ? 'completed'
          : 'pending';
        if (
          (tm.team1_id || '') !== team1 ||
          (tm.team2_id || '') !== team2 ||
          (tm.status || 'pending') !== status
        ) {
          updates.push({ id: tm.id, team1_id: team1, team2_id: team2, status });
        }
      });
    });
    if (!updates.length) return;
    const key = JSON.stringify(updates);
    if (syncRef.current === key) return;
    syncRef.current = key;
    base44.entities.TournamentMatch
      .bulkUpdate(updates)
      .then(() => queryClient.invalidateQueries(['tournament-matches', selectedId]));
  }, [derived, tmMatches, matchesMap, selectedId, queryClient]);

  // Persist champion + completed status once the final is decided.
  const championRef = useRef('');
  useEffect(() => {
    if (!derived || !selected) return;
    const ko = derived.knockout;
    const finalMatch = ko?.state[ko?.totalRounds]?.[0];
    const champion = finalMatch?.winner;
    const key = `${selected.id}|${champion}`;
    if (champion && selected.champion_team_id !== champion && championRef.current !== key) {
      championRef.current = key;
      base44.entities.Tournament
        .update(selected.id, { champion_team_id: champion, status: 'completed' })
        .then(() => queryClient.invalidateQueries(['tournaments']));
    } else if (!champion && selected.champion_team_id && championRef.current !== key) {
      // The final's winner was undone — drop the champion so the game can be
      // played again.
      championRef.current = key;
      base44.entities.Tournament
        .update(selected.id, { champion_team_id: '', status: 'in_progress' })
        .then(() => queryClient.invalidateQueries(['tournaments']));
    }
  }, [derived, selected, queryClient]);

  const handleSetWinner = async (tmId, winnerId) => {
    // An empty winner undoes a tap made by mistake, so the game can still be
    // started or scored.
    await base44.entities.TournamentMatch.update(tmId, {
      winner_team_id: winnerId || '',
      ...(winnerId ? { status: 'completed' } : {})
    });
    queryClient.invalidateQueries(['tournament-matches', selectedId]);
  };

  const handleStartGame = (tmId, team1Id, team2Id) => {
    navigate(
      createPageUrl('MatchSetup') +
        `?team1_id=${team1Id}&team2_id=${team2Id}&tournament_match_id=${tmId}`
    );
  };

  const handleOpenMatch = (matchId, status) => {
    if (status === 'completed')
      navigate(createPageUrl('Scorecard') + `?matchId=${matchId}`);
    else if (status === 'setup')
      navigate(createPageUrl('MatchSetup') + `?matchId=${matchId}`);
    else navigate(createPageUrl('LiveScoring') + `?matchId=${matchId}`);
  };

  const handleDeleteTournament = async (id) => {
    if (!window.confirm('Delete this tournament and all its bracket matches?')) return;
    await base44.entities.TournamentMatch.deleteMany({ tournament_id: id });
    // Auction-made tournaments own their teams and players.
    await base44.entities.Player.deleteMany({ tournament_id: id });
    await base44.entities.Team.deleteMany({ tournament_id: id });
    await base44.entities.Tournament.delete(id);
    queryClient.invalidateQueries(['tournaments']);
    queryClient.invalidateQueries(['teams', mode]);
    setSelectedId(null);
  };

  // Build the fixture list for a tournament that doesn't have one yet.
  const handleCreateFixtures = async () => {
    if (!selected || creatingFixtures) return;
    setCreatingFixtures(true);
    try {
      const fixtures = generateTournamentFixtures(selected);
      if (!fixtures.length) return;
      await base44.entities.TournamentMatch.bulkCreate(fixtures);
      await base44.entities.Tournament.update(selected.id, { status: 'in_progress' });
      queryClient.invalidateQueries(['tournament-matches', selectedId]);
      queryClient.invalidateQueries(['tournaments']);
    } finally {
      setCreatingFixtures(false);
    }
  };

  // Fixture sheet to send to teams: who plays whom, and when.
  const handleFixturePdf = () => {
    if (!selected) return;
    downloadFixtureSheet({ tournament: selected, tournamentMatches: tmMatches, teamsMap, matchesMap });
  };

  if (selected) {
    const isPlayoffs = selected.format === 'league_playoffs';
    const isQualifiers = selected.format === 'league_qualifiers';
    const isLeagueKO = selected.format === 'league_knockout';
    const isLeagueStage = isLeagueKO || isPlayoffs || isQualifiers;
    const formatLabel = isPlayoffs
      ? 'League + Playoffs'
      : isQualifiers
      ? 'League + Qualifiers'
      : isLeagueKO
      ? 'League + Knockout'
      : 'Knockout';
    return (
      <div className="pb-24 md:pb-6">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => setSelectedId(null)} className="text-slate-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-white truncate">{selected.name}</h1>
            <p className="text-slate-400 text-xs">{formatLabel} · {selected.num_teams} teams</p>
          </div>
          {selected.status === 'completed' && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 text-amber-400 text-sm font-medium shrink-0">
              <Crown className="w-4 h-4" />
              {teamsMap[selected.champion_team_id]?.name || 'Champion'}
            </span>
          )}
          <button
            onClick={() =>
              navigate(createPageUrl('Auction') + `?tournamentId=${selected.id}`)
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold shrink-0"
            title="Run the player auction for this tournament"
          >
            <Gavel className="w-4 h-4" />
            <span className="hidden sm:inline">Auction</span>
          </button>
          <ShareTournamentLinkButton tournamentId={selected.id} tournamentName={selected.name} />
          <button
            onClick={handleFixturePdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 text-xs font-semibold shrink-0"
            title="Download the fixture list as a PDF to share with teams"
          >
            <FileDown className="w-4 h-4" />
            <span className="hidden sm:inline">Fixtures PDF</span>
          </button>
          <button
            onClick={() => handleDeleteTournament(selected.id)}
            className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-400/10"
            title="Delete tournament"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Bracket / Statistics */}
        <div className="flex items-center gap-1.5 mb-5">
          <button
            onClick={() => setView('tournament')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              view === 'tournament'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            {isLeagueStage ? 'League & Bracket' : 'Bracket'}
          </button>
          <button
            onClick={() => setView('teams')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              view === 'teams'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Teams
          </button>
          <button
            onClick={() => setView('stats')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              view === 'stats'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Statistics
          </button>
        </div>

        {view === 'teams' ? (
          <TournamentTeams
            tournament={selected}
            teams={tournamentTeams}
            onAddTeam={() => setShowAddTeam(true)}
            onTeamUpdated={refreshAfterTeamAdded}
          />
        ) : view === 'stats' ? (
          <TournamentStats
            tournament={selected}
            tournamentMatches={tmMatches}
            matches={allMatches}
            teams={modeTeams}
            onOpenMatch={(matchId) => handleOpenMatch(matchId, matchesMap[matchId]?.status)}
          />
        ) : !derived ? (
          tmLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
          ) : (
            <div className="text-center py-12 px-4 rounded-2xl bg-slate-800/40 border border-slate-700/60">
              <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-slate-800 flex items-center justify-center">
                <CalendarPlus className="w-7 h-7 text-slate-500" />
              </div>
              <h3 className="text-base font-semibold text-white mb-1">No fixtures yet</h3>
              <p className="text-sm text-slate-400 mb-4 max-w-md mx-auto">
                Create the fixture list for this tournament — every match in the format you chose.
              </p>
              <Button
                onClick={handleCreateFixtures}
                disabled={creatingFixtures}
                className="bg-emerald-500 hover:bg-emerald-600"
              >
                {creatingFixtures ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CalendarPlus className="w-4 h-4 mr-2" />
                )}
                Create fixtures
              </Button>
            </div>
          )
        ) : isLeagueStage ? (
          <>
            <LeagueView
              leagueMatches={derived.leagueMatches}
              standings={derived.standings}
              teamsMap={teamsMap}
              matchesMap={matchesMap}
              leagueComplete={derived.leagueComplete}
              qualification={derived.qualification}
              knockoutTeams={selected.knockout_teams || 4}
              seedLabels={
                isPlayoffs
                  ? ['Final', 'SF', 'SF', 'OUT']
                  : isQualifiers
                  ? ['Q1', 'Q1', 'EL', 'EL']
                  : undefined
              }
              footerNote={
                isPlayoffs
                  ? 'Table topper goes straight to the Final · 2nd vs 3rd in the Semifinal · the rest eliminated · Win = 2 pts'
                  : isQualifiers
                  ? '1st vs 2nd in Qualifier 1 · 3rd vs 4th in the Eliminator · the rest eliminated · Win = 2 pts'
                  : undefined
              }
              onSetWinner={handleSetWinner}
              onStartGame={handleStartGame}
              onOpenMatch={handleOpenMatch}
            />
            {isPlayoffs && derived.leagueComplete && derived.standings.length >= 4 && (
              <div className="mt-6 grid sm:grid-cols-3 gap-2">
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 flex items-center gap-2.5">
                  <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wide">Straight to Final</div>
                    <div className="text-sm text-white font-medium truncate">
                      {teamsMap[derived.standings[0].id]?.name || 'TBD'}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-blue-500/40 bg-blue-500/10 p-3 flex items-center gap-2.5">
                  <Trophy className="w-4 h-4 text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-blue-400 font-semibold uppercase tracking-wide">Semifinal</div>
                    <div className="text-sm text-white font-medium truncate">
                      {teamsMap[derived.standings[1].id]?.name || 'TBD'} vs {teamsMap[derived.standings[2].id]?.name || 'TBD'}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 flex items-center gap-2.5">
                  <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-red-400 font-semibold uppercase tracking-wide">Eliminated</div>
                    <div className="text-sm text-white font-medium truncate">
                      {teamsMap[derived.standings[3].id]?.name || 'TBD'}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {isQualifiers && derived.knockout && (
              <RoadToFinal
                teamsMap={teamsMap}
                matchesMap={matchesMap}
                seeds={derived.standings.slice(0, 4).map((s) => s.id)}
                matches={[1, 2, 3, 4].map((r) => derived.knockout.state[r]?.[0] || {})}
                onSetWinner={handleSetWinner}
                onStartGame={handleStartGame}
                onOpenMatch={handleOpenMatch}
              />
            )}
            {derived.knockout && !isQualifiers && (
              <div className="mt-8">
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="text-sm font-semibold text-white uppercase tracking-wide">{isPlayoffs ? 'Playoffs' : 'Knockout'}</h2>
                  {!derived.leagueComplete && (
                    <span className="text-xs text-slate-500">· seeds after league stage</span>
                  )}
                </div>
                <BracketView
                  derived={derived.knockout}
                  teamsMap={teamsMap}
                  matchesMap={matchesMap}
                  onSetWinner={handleSetWinner}
                  onStartGame={handleStartGame}
                  onOpenMatch={handleOpenMatch}
                />
              </div>
            )}
          </>
        ) : (
          <BracketView
            derived={derived.knockout}
            teamsMap={teamsMap}
            matchesMap={matchesMap}
            onSetWinner={handleSetWinner}
            onStartGame={handleStartGame}
            onOpenMatch={handleOpenMatch}
          />
        )}

        <AddTeamModal
          open={showAddTeam}
          onOpenChange={setShowAddTeam}
          tournament={selected}
          onSaved={() => {
            refreshAfterTeamAdded();
            setView('teams');
          }}
        />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={refetchTournaments}>
    <div className="pb-24 md:pb-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Tournaments</h1>
          <p className="text-slate-400 text-sm">
            Create knockout brackets & track the road to the final
          </p>
        </div>
        <Button
          onClick={() => setShowCreate(true)}
          className="bg-emerald-500 hover:bg-emerald-600"
        >
          <Plus className="w-4 h-4 mr-2" /> New
        </Button>
      </div>

      <Link
        to="/PublicTournaments"
        className="inline-flex items-center gap-1.5 mb-4 text-xs font-semibold text-slate-400 hover:text-emerald-400 transition-colors"
      >
        <Globe className="w-3.5 h-3.5" />
        Browse tournaments from every CrickTrack profile
      </Link>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      ) : modeTournaments.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-800 flex items-center justify-center">
            <Trophy className="w-8 h-8 text-slate-600" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No {modeLabel} tournaments yet</h3>
          <p className="text-slate-400 text-sm mb-4">
            Create your first {modeLabel} knockout tournament
          </p>
          <Button
            onClick={() => setShowCreate(true)}
            className="bg-emerald-500 hover:bg-emerald-600"
          >
            <Plus className="w-4 h-4 mr-2" /> New Tournament
          </Button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modeTournaments.map((t) => {
            const champ = teamsMap[t.champion_team_id];
            return (
              <div
                key={t.id}
                role="button"
                tabIndex={0}
                onClick={() => openTournament(t.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openTournament(t.id);
                  }
                }}
                className="text-left p-5 rounded-2xl bg-slate-800/50 border border-slate-700/50 hover:border-emerald-500/50 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      t.status === 'completed'
                        ? 'bg-amber-500/20 text-amber-400'
                        : t.status === 'in_progress'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-slate-500/20 text-slate-400'
                    }`}
                  >
                    {t.status === 'completed'
                      ? 'Completed'
                      : t.status === 'in_progress'
                      ? 'In Progress'
                      : 'Setup'}
                  </span>
                  <div className="flex items-center gap-1">
                    {t.status === 'completed' && champ && (
                      <Crown className="w-4 h-4 text-amber-400" />
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTournament(t.id);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-400/10"
                      title="Delete tournament"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h3 className="font-semibold text-white mb-1">{t.name}</h3>
                <p className="text-sm text-slate-400">
                  {t.num_teams} teams ·{' '}
                  {t.format === 'league_playoffs'
                    ? 'League + Playoffs'
                    : t.format === 'league_qualifiers'
                    ? 'League + Qualifiers'
                    : t.format === 'league_knockout'
                    ? 'League + KO'
                    : 'Knockout'}
                  {t.creation_mode === 'auction' && ' · Auction'}
                </p>
                {champ && (
                  <p className="text-sm text-amber-400 mt-2">🏆 {champ.name}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <CreateTournamentModal
          teams={modeTeams.filter((t) => !t.tournament_id)}
          onClose={() => setShowCreate(false)}
          onCreated={(id, creationMode) => {
            setShowCreate(false);
            if (creationMode === 'auction') {
              navigate(createPageUrl('Auction') + `?tournamentId=${id}`);
              return;
            }
            openTournament(id);
          }}
        />
      )}
    </div>
    </PullToRefresh>
  );
}