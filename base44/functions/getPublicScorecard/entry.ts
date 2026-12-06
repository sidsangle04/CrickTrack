import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { toList, strip, slimMatch } from '../../shared/publicShare.ts';

// Public, read-only scorecard for a completed match. No sign-in required:
// anyone holding the match link may view the final result and stats.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const { match_id, live } = await req.json().catch(() => ({}));
    if (!match_id) return Response.json({ error: 'match_id is required' }, { status: 400 });

    const service = base44.asServiceRole;
    const match = await service.entities.Match.get(match_id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!match) return Response.json({ error: 'Scorecard not found' }, { status: 404 });
    // A live-view link may be opened while the match is still being scored; the
    // plain scorecard link still waits for the final result.
    if (!live && match.status !== 'completed') {
      return Response.json({ error: 'This scorecard becomes public once the match is complete' }, { status: 403 });
    }

    const [inningsRaw, batterRaw, bowlerRaw, partnershipRaw] = await Promise.all([
      service.entities.Innings.filter({ match_id }, { limit: 20 }),
      service.entities.BatterInnings.filter({ match_id }, { limit: 200 }),
      service.entities.BowlerInnings.filter({ match_id }, { limit: 200 }),
      service.entities.Partnership.filter({ match_id }, { limit: 50 }),
    ]);

    const innings = toList(inningsRaw);
    const batterInnings = toList(batterRaw);
    const bowlerInnings = toList(bowlerRaw);
    const partnerships = toList(partnershipRaw);

    const teamIds = [...new Set([match.team1_id, match.team2_id, ...innings.map((i) => i.batting_team_id)].filter(Boolean))];
    const playerIds = [...new Set([...batterInnings, ...bowlerInnings].map((r) => r.player_id).filter(Boolean))];

    const [teamsRaw, playersRaw] = await Promise.all([
      teamIds.length ? service.entities.Team.filter({ id: { $in: teamIds } }, { limit: 20 }) : [],
      playerIds.length ? service.entities.Player.filter({ id: { $in: playerIds } }, { limit: 200 }) : [],
    ]);

    // Live view: the balls of the innings being played, so a spectator page can
    // show the current over without pulling the whole match history.
    let liveInningsId = '';
    let recentDeliveries = [];
    if (live) {
      const inProgress = [...innings]
        .sort((a, b) => (a.innings_number ?? 0) - (b.innings_number ?? 0))
        .filter((i) => i.status === 'in_progress')
        .pop();
      if (inProgress) {
        liveInningsId = inProgress.id;
        const raw = await service.entities.Delivery.filter({ innings_id: inProgress.id }, { limit: 400 });
        recentDeliveries = toList(raw)
          .map((d) => ({
            over_number: d.over_number,
            ball_in_over: d.ball_in_over,
            runs_total: d.runs_total,
            runs_bat: d.runs_bat,
            is_wide: !!d.is_wide,
            is_no_ball: !!d.is_no_ball,
            is_bye: !!d.is_bye,
            is_leg_bye: !!d.is_leg_bye,
            is_wicket: !!d.is_wicket,
            wicket_type: d.wicket_type || '',
            is_legal_delivery: d.is_legal_delivery !== false,
            striker_id: d.striker_id,
            bowler_id: d.bowler_id,
            is_voided: !!d.is_voided,
          }))
          // Oldest first, so the current over reads left to right; only the tail
          // of the innings travels to the page.
          .sort(
            (a, b) =>
              (a.over_number ?? 0) - (b.over_number ?? 0) ||
              (a.ball_in_over ?? 0) - (b.ball_in_over ?? 0)
          )
          .slice(-36);
      }
    }

    return Response.json({
      match: slimMatch(match),
      innings: innings.map((i) => ({
        id: i.id,
        innings_number: i.innings_number,
        batting_team_id: i.batting_team_id,
        is_super_over: i.is_super_over,
        super_over_number: i.super_over_number,
        total_runs: i.total_runs,
        total_wickets: i.total_wickets,
        total_balls: i.total_balls,
        extras_wide: i.extras_wide,
        extras_no_ball: i.extras_no_ball,
        extras_byes: i.extras_byes,
        extras_leg_byes: i.extras_leg_byes,
        status: i.status,
        target: i.target,
        end_reason: i.end_reason,
        current_striker_id: i.current_striker_id,
        current_non_striker_id: i.current_non_striker_id,
        current_bowler_id: i.current_bowler_id,
        current_over_number: i.current_over_number,
        current_ball_in_over: i.current_ball_in_over,
      })),
      batterInnings: strip(batterInnings),
      bowlerInnings: strip(bowlerInnings),
      partnerships: strip(partnerships),
      teams: toList(teamsRaw).map((t) => ({ id: t.id, name: t.name, short_name: t.short_name })),
      players: toList(playersRaw).map((p) => ({ id: p.id, name: p.name })),
      live_innings_id: liveInningsId,
      recentDeliveries,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}