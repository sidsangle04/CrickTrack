import { getOversDisplay } from '@/lib/scorecardText';

// One line per innings already played in a match, so a spectator sees both
// teams' scores on the fixture list and the live card without opening anything.
export function matchScorecards(match, innings = [], teamsMap = {}) {
  if (!match) return [];
  return innings
    .filter((i) => i.match_id === match.id && !i.is_super_over)
    .sort((a, b) => (a.innings_number ?? 0) - (b.innings_number ?? 0))
    .map((i) => ({
      inningsId: i.id,
      teamId: i.batting_team_id,
      teamName: teamsMap[i.batting_team_id]?.name || 'Team',
      score: `${i.total_runs ?? 0}/${i.total_wickets ?? 0}`,
      overs: getOversDisplay(i.total_balls),
    }));
}

export const isLiveMatch = (match) =>
  match?.status === 'live' || match?.status === 'innings_break' || match?.status === 'super_over';