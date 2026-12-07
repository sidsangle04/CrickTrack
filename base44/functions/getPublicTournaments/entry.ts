import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { toList } from '../../shared/publicShare.ts';

// Public, read-only directory of tournaments. No sign-in required: any visitor
// can see every tournament being played on CrickTrack, whichever account owns
// it, together with its latest results.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const { ground_mode } = await req.json().catch(() => ({}));
    const service = base44.asServiceRole;

    // Who is asking, when they are signed in. Their own tournaments open in the
    // editable view; everyone else's stay read-only.
    const me = await base44.auth.me().catch(() => null);

    const query = ground_mode ? { ground_mode } : {};
    const tournaments = toList(
      await service.entities.Tournament.filter(query, { sort: '-updated_date', limit: 60 })
    );
    if (!tournaments.length) return Response.json({ tournaments: [] });

    const ids = tournaments.map((t) => t.id);
    const fixtures = toList(
      await service.entities.TournamentMatch.filter({ tournament_id: { $in: ids } }, { limit: 1000 })
    );

    const linkedIds = [...new Set(fixtures.map((f) => f.match_id).filter(Boolean))];
    const matches = linkedIds.length
      ? toList(await service.entities.Match.filter({ id: { $in: linkedIds } }, { limit: 500 }))
      : [];
    const matchMap = new Map(matches.map((m) => [m.id, m]));

    const teamIds = [
      ...new Set(
        [
          ...tournaments.flatMap((t) => t.team_ids || []),
          ...fixtures.flatMap((f) => [f.team1_id, f.team2_id]),
          ...matches.flatMap((m) => [m.team1_id, m.team2_id]),
        ].filter(Boolean)
      ),
    ];
    const teams = teamIds.length
      ? toList(await service.entities.Team.filter({ id: { $in: teamIds } }, { limit: 500 }))
      : [];
    const teamMap = new Map(teams.map((t) => [t.id, t]));
    const teamName = (id) => teamMap.get(id)?.name || 'Team';

    const list = tournaments.map((t) => {
      const own = fixtures.filter((f) => f.tournament_id === t.id);
      const liveStatuses = ['live', 'innings_break', 'super_over'];

      const played = own.filter((f) => {
        const m = matchMap.get(f.match_id);
        return f.winner_team_id || m?.status === 'completed';
      });
      const live = own.filter((f) => liveStatuses.includes(matchMap.get(f.match_id)?.status));

      const results = own
        .map((f) => ({ fixture: f, match: matchMap.get(f.match_id) }))
        .filter(({ match }) => match && match.status === 'completed')
        .sort((a, b) => String(b.match.date || '').localeCompare(String(a.match.date || '')))
        .slice(0, 3)
        .map(({ fixture, match }) => ({
          match_id: match.id,
          date: match.date,
          team1: teamName(match.team1_id),
          team2: teamName(match.team2_id),
          result: match.result || '',
          winner_id: match.winner_id || fixture.winner_team_id || '',
        }));

      return {
        id: t.id,
        name: t.name,
        format: t.format || 'knockout',
        status: t.status || 'setup',
        ground_mode: t.ground_mode || 'turf',
        num_teams: t.num_teams || (t.team_ids || []).length,
        updated_date: t.updated_date,
        champion: t.champion_team_id ? teamName(t.champion_team_id) : '',
        fixtures_total: own.length,
        fixtures_played: played.length,
        live_count: live.length,
        is_mine: !!me?.id && t.created_by_id === me.id,
        results,
      };
    });

    return Response.json({ tournaments: list });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}