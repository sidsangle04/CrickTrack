// The player rating behind Player of the Match. The tournament MVP adds the
// same per-innings figures up across every completed match, so an award in a
// single game and the season-long award are scored the same way.

export const WICKET_VALUE = 25;
export const CATCH_POINTS = 8;
export const STUMPING_POINTS = 8;
export const RUN_OUT_POINTS = 12;

// Batting points for one innings.
export function battingPoints(b = {}) {
  const runs = b.runs || 0;
  const balls = b.balls_faced || 0;
  const fours = b.fours || 0;
  const sixes = b.sixes || 0;

  let pts = runs; // base runs
  pts += fours * 1 + sixes * 2; // boundaries
  if (runs >= 100) pts += 10;
  else if (runs >= 50) pts += 5;
  if (b.status === 'not_out') pts += 2; // anchoring bonus for finishing not out
  if (balls > 0) {
    const sr = (runs / balls) * 100;
    // 0.5/pt above or below SR 100 when facing more than 5 balls,
    // 0.3/pt for small cameos (5 balls or fewer), bonus capped at +50
    const factor = balls <= 5 ? 0.3 : 0.5;
    let adj = factor * (sr - 100);
    if (balls <= 5 && adj > 50) adj = 50;
    pts += adj;
  }
  return pts;
}

// Bowling points for one spell.
export function bowlingPoints(b = {}) {
  const wickets = b.wickets || 0;
  const runsConceded = b.runs_conceded || 0;
  const balls = b.balls || 0;
  const dots = b.dots || 0;

  let pts = wickets * WICKET_VALUE;
  pts += dots; // dot ball bonus
  if (balls > 0) {
    const econ = runsConceded / (balls / 6);
    if (econ < 6) pts += 3 * (6 - econ);
    else if (econ > 9) pts -= 3 * (econ - 9);
  }
  return pts;
}

// Fielding points from a fielder's dismissal counts.
export function fieldingPoints({ catches = 0, stumpings = 0, run_outs = 0 } = {}) {
  return catches * CATCH_POINTS + stumpings * STUMPING_POINTS + run_outs * RUN_OUT_POINTS;
}

export function computePlayerRatings({ innings, batterInnings, bowlerInnings, deliveries }) {
  const reg = innings.filter((i) => !i.is_super_over).map((i) => i.id);
  const validInn = (id) => reg.includes(id);

  const ratings = {};

  const ensure = (playerId, teamId) => {
    if (!ratings[playerId])
      ratings[playerId] = {
        player_id: playerId,
        team_id: teamId,
        batting: 0,
        bowling: 0,
        fielding: 0,
        breakdown: {},
      };
    if (teamId && !ratings[playerId].team_id) ratings[playerId].team_id = teamId;
    return ratings[playerId];
  };

  // Batting
  batterInnings
    .filter((b) => validInn(b.innings_id))
    .forEach((b) => {
      const r = ensure(b.player_id);
      const pts = battingPoints(b);
      const runs = b.runs || 0;
      const balls = b.balls_faced || 0;
      r.batting = pts;
      r.breakdown.batting = {
        runs,
        balls,
        fours: b.fours || 0,
        sixes: b.sixes || 0,
        sr: balls > 0 ? (runs / balls) * 100 : 0,
        notOut: b.status === 'not_out',
        pts,
      };
    });

  // Bowling
  bowlerInnings
    .filter((b) => validInn(b.innings_id))
    .forEach((b) => {
      const r = ensure(b.player_id);
      const pts = bowlingPoints(b);
      const balls = b.balls || 0;
      const runsConceded = b.runs_conceded || 0;
      r.bowling = pts;
      r.breakdown.bowling = {
        wickets: b.wickets || 0,
        runsConceded,
        balls,
        dots: b.dots || 0,
        econ: balls > 0 ? runsConceded / (balls / 6) : 0,
        pts,
      };
    });

  // Fielding — from deliveries (catches, stumpings, run outs via fielder_id)
  deliveries
    .filter((d) => !d.is_voided && validInn(d.innings_id) && d.is_wicket && d.fielder_id)
    .forEach((d) => {
      const r = ensure(d.fielder_id);
      if (d.wicket_type === 'caught') r.fielding += CATCH_POINTS;
      else if (d.wicket_type === 'stumped') r.fielding += STUMPING_POINTS;
      else if (d.wicket_type === 'run_out') r.fielding += RUN_OUT_POINTS;
      r.breakdown.fielding = r.breakdown.fielding || { catches: 0, stumpings: 0, runOuts: 0, pts: 0 };
      if (d.wicket_type === 'caught') r.breakdown.fielding.catches += 1;
      else if (d.wicket_type === 'stumped') r.breakdown.fielding.stumpings += 1;
      else if (d.wicket_type === 'run_out') r.breakdown.fielding.runOuts += 1;
    });
  Object.values(ratings).forEach((r) => {
    if (r.breakdown.fielding) r.breakdown.fielding.pts = r.fielding;
  });

  const ranked = Object.values(ratings)
    .map((r) => ({ ...r, total: r.batting + r.bowling + r.fielding }))
    .filter((r) => r.total !== 0)
    .sort((a, b) => b.total - a.total);

  return ranked;
}