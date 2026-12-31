// One derivation of a tournament's league table, qualification and bracket,
// shared by the tournament window and the public share page so a spectator sees
// exactly the same standings and road to the final the owner sees.

import {
  deriveBracket,
  computeStandings,
  leagueComplete,
  seedKnockoutRound1,
  seedPlayoffs,
  seedQualifierPlayoffs,
  deriveQualifierBracket,
} from '@/lib/bracket';
import { computeQualification } from '@/lib/qualification';

export function deriveTournamentView({
  tournament,
  tournamentMatches = [],
  matchesMap = {},
  inningsByMatch = {},
  teamsMap = {},
}) {
  const format = tournament?.format || 'knockout';

  if (format === 'knockout') {
    return { format: 'knockout', knockout: deriveBracket(tournamentMatches, matchesMap) };
  }

  const leagueMatches = tournamentMatches.filter((m) => m.stage === 'league');
  const knockoutMatches = tournamentMatches.filter((m) => m.stage !== 'league');
  // Once the league is decided the table is locked to the snapshot saved on the
  // tournament, so it stops moving while the knockout games are played.
  const frozen =
    Array.isArray(tournament?.final_standings) && tournament.final_standings.length
      ? tournament.final_standings
      : null;
  const standings = frozen || computeStandings(leagueMatches, matchesMap, inningsByMatch);
  const done = leagueComplete(leagueMatches, matchesMap) || !!frozen;

  let knockout = null;
  let qualifyPlaces = tournament?.knockout_teams || 4;

  if (format === 'league_playoffs') {
    qualifyPlaces = 3;
    const roundTeams = done
      ? seedPlayoffs(standings, knockoutMatches, matchesMap).roundTeams
      : null;
    knockout = knockoutMatches.length
      ? deriveBracket(knockoutMatches, matchesMap, { roundTeams })
      : null;
  } else if (format === 'league_qualifiers') {
    qualifyPlaces = 4;
    const seeds = done ? seedQualifierPlayoffs(standings) : null;
    knockout = knockoutMatches.length
      ? deriveQualifierBracket(knockoutMatches, matchesMap, seeds)
      : null;
  } else {
    const round1Teams = done
      ? seedKnockoutRound1(
          standings,
          tournament?.knockout_teams || 4,
          tournament?.knockout_pairing || 'standard'
        )
      : null;
    knockout = knockoutMatches.length
      ? deriveBracket(knockoutMatches, matchesMap, { round1Teams })
      : null;
  }

  const qualification = computeQualification({
    standings,
    leagueMatches,
    matchesMap,
    teamsMap,
    qualifyPlaces,
  });

  return { format, leagueMatches, standings, leagueComplete: done, knockout, qualification };
}