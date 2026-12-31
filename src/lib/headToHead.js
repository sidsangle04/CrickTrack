// Head-to-head maths for the Compare section.
// Builds the direct batter-vs-bowler record from ball-by-ball deliveries and
// each player's output in the matches they both appeared in.
//
// Each player is passed as a person with an `ids` list — every record that
// shares their stable player ID — so a person held in several records still
// counts as one player.
//
// Bowling is credited from the scorecard (BatterInnings.dismissed_by_bowler_id)
// as well as from tagged deliveries, so a wicket still counts when the match
// was scored without ball-by-ball tagging.

// Dismissal types credited to the bowler (run outs / retirements don't count)
const BOWLER_CREDITED = ['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket'];

// Runs the bowler is charged with (byes, leg byes and penalties are not his)
const concededOn = (d) =>
  (d.runs_total || 0) - (d.bye_runs || 0) - (d.leg_bye_runs || 0) - (d.penalty_runs || 0);

const matchIdsOf = (items) => new Set(items.map((i) => i.match_id));

// Every record id that belongs to one player identity.
const idsOf = (player) => {
  if (Array.isArray(player?.ids) && player.ids.length) return new Set(player.ids);
  return new Set(player?.id ? [player.id] : []);
};

// One batter's record against one specific bowler.
function againstBowler(batterIds, bowlerIds, deliveries, batterInnings) {
  const d = deliveries.filter((x) => bowlerIds.has(x.bowler_id) && batterIds.has(x.striker_id));
  const balls = d.filter((x) => !x.is_wide).length;
  const legalBalls = d.filter((x) => x.is_legal_delivery !== false).length;
  const runs = d.reduce((s, x) => s + (x.runs_bat || 0), 0);
  const fours = d.filter((x) => (x.runs_bat || 0) === 4).length;
  const sixes = d.filter((x) => (x.runs_bat || 0) === 6).length;
  const dots = d.filter((x) => (x.runs_total || 0) === 0 && !x.is_wicket).length;
  const conceded = d.reduce((s, x) => s + concededOn(x), 0);

  // Scorecard dismissals — the fuller record, and the only one available when
  // the innings was scored without delivery tagging.
  const card = batterInnings.filter(
    (b) =>
      batterIds.has(b.player_id) &&
      bowlerIds.has(b.dismissed_by_bowler_id) &&
      BOWLER_CREDITED.includes(b.dismissal_type)
  );
  const fromBall = d.filter(
    (x) => x.is_wicket && batterIds.has(x.player_out_id) && BOWLER_CREDITED.includes(x.wicket_type)
  );
  const outs = card.length > 0 ? card : fromBall;

  const matchIds = new Set([...d.map((x) => x.match_id), ...card.map((b) => b.match_id)]);

  return {
    deliveries: d.length,
    balls,
    runs,
    fours,
    sixes,
    dots,
    conceded,
    dismissals: outs.length,
    dismissalTypes: outs.map((o) => o.dismissal_type || o.wicket_type),
    strikeRate: balls > 0 ? (runs / balls) * 100 : 0,
    economy: legalBalls > 0 ? (conceded / legalBalls) * 6 : 0,
    matches: matchIds.size,
    // Points the batter earns in the duel, and the points his bowling earns him
    batPoints: runs + fours * 2 + sixes * 4,
    bowlPoints: outs.length * 25 + dots * 1.5,
  };
}

// A player's runs and wickets across a given set of matches.
function inMatches(playerIds, matchIds, batterInnings, bowlerInnings) {
  const bat = batterInnings.filter((b) => playerIds.has(b.player_id) && matchIds.has(b.match_id));
  const bowl = bowlerInnings.filter((b) => playerIds.has(b.player_id) && matchIds.has(b.match_id));

  const runs = bat.reduce((s, b) => s + (b.runs || 0), 0);
  const balls = bat.reduce((s, b) => s + (b.balls_faced || 0), 0);
  const wickets = bowl.reduce((s, b) => s + (b.wickets || 0), 0);
  const bowlBalls = bowl.reduce((s, b) => s + (b.overs || 0) * 6 + (b.balls || 0), 0);
  const bowlRuns = bowl.reduce((s, b) => s + (b.runs_conceded || 0), 0);

  return {
    battingInnings: bat.length,
    runs,
    strikeRate: balls > 0 ? (runs / balls) * 100 : 0,
    bowlingInnings: bowl.length,
    wickets,
    economy: bowlBalls > 0 ? (bowlRuns / bowlBalls) * 6 : 0,
  };
}

export function buildHeadToHead({ playerA, playerB, deliveries, batterInnings, bowlerInnings, matches }) {
  const idsA = idsOf(playerA);
  const idsB = idsOf(playerB);

  // Who appeared in which match: playing XI, or an innings record for that game
  const appearances = new Map();
  const note = (matchId, playerId) => {
    if (!appearances.has(matchId)) appearances.set(matchId, new Set());
    appearances.get(matchId).add(playerId);
  };
  batterInnings.forEach((b) => note(b.match_id, b.player_id));
  bowlerInnings.forEach((b) => note(b.match_id, b.player_id));

  const played = (m, ids) =>
    (m.team1_playing_xi || []).some((id) => ids.has(id)) ||
    (m.team2_playing_xi || []).some((id) => ids.has(id)) ||
    [...ids].some((id) => appearances.get(m.id)?.has(id) === true);

  const shared = matches.filter((m) => played(m, idsA) && played(m, idsB));
  // Match records key on `id` — `match_id` only exists on innings and deliveries
  const sharedIds = new Set(shared.map((m) => m.id));
  const sharedDeliveries = deliveries.filter((d) => sharedIds.has(d.match_id));
  const sharedInnings = batterInnings.filter((b) => sharedIds.has(b.match_id));

  // aVsB: player A with the bat against player B's bowling
  const aVsB = againstBowler(idsA, idsB, sharedDeliveries, sharedInnings);
  const bVsA = againstBowler(idsB, idsA, sharedDeliveries, sharedInnings);

  const duelDeliveries = sharedDeliveries.filter(
    (d) =>
      (idsA.has(d.striker_id) && idsB.has(d.bowler_id)) ||
      (idsB.has(d.striker_id) && idsA.has(d.bowler_id))
  );
  const duelDismissals = sharedInnings.filter(
    (b) =>
      (idsA.has(b.player_id) && idsB.has(b.dismissed_by_bowler_id)) ||
      (idsB.has(b.player_id) && idsA.has(b.dismissed_by_bowler_id))
  );

  const pointsA = aVsB.batPoints + bVsA.bowlPoints;
  const pointsB = bVsA.batPoints + aVsB.bowlPoints;
  const total = pointsA + pointsB;
  const duelShareA = total > 0 ? (pointsA / total) * 100 : 50;

  return {
    sharedCount: shared.length,
    withBallByBall: matchIdsOf(sharedDeliveries).size,
    duelMatches: new Set([
      ...duelDeliveries.map((d) => d.match_id),
      ...duelDismissals.map((b) => b.match_id),
    ]).size,
    hasDuel: aVsB.deliveries > 0 || bVsA.deliveries > 0 || aVsB.dismissals > 0 || bVsA.dismissals > 0,
    hasBallByBall: aVsB.deliveries > 0 || bVsA.deliveries > 0,
    aVsB,
    bVsA,
    duelShareA,
    // A gap of five points or less means neither player holds a real upper hand
    duelEven: Math.abs(duelShareA - 50) <= 5,
    sharedA: inMatches(idsA, sharedIds, batterInnings, bowlerInnings),
    sharedB: inMatches(idsB, sharedIds, batterInnings, bowlerInnings),
  };
}