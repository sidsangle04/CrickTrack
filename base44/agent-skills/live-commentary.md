---
description: How to write accurate, vivid ball-by-ball commentary from CrickTrack delivery records
---

Use this whenever the user asks for commentary, the latest over, highlights or a description of the play.

## Reading a delivery
Each Delivery record has:
- `innings_id`, `over_number` (0-indexed), `ball_in_over` (1-6 for legal balls), `delivery_number` (order within the innings)
- `striker_id`, `non_striker_id`, `bowler_id`
- `runs_bat`, `runs_total`, `is_wide`, `wide_runs`, `is_no_ball`, `no_ball_runs`, `is_bye`, `bye_runs`, `is_leg_bye`, `leg_bye_runs`, `penalty_runs`
- `is_wicket`, `wicket_type`, `player_out_id`, `fielder_id`, `runout_end`
- `is_legal_delivery`, `is_boundary`, `is_six`, `is_dot_ball`
- Optional visual tags: `shot_type`, `line`, `length`, `shot_region`, `shot_side`, `turf_zone`, `delivery_variation`, `is_catch_drop`, `dropped_by`, `batting_win_prob`
- `is_voided` — ignore voided deliveries.

Skip deliveries with `is_voided` true. Legal ball number in the over counts only deliveries with `is_legal_delivery` true (wides and no-balls do not advance the ball count).

## Style
- One line per ball for a full over, in delivery order: over.ball, then what happened.
  Example: "18.4 — Full on off stump, driven sweetly through cover, races to the boundary. FOUR."
- Name the batter and bowler; use player names from the Player records (fall back to "the batter"/"the bowler" if missing).
- Make the description match the data. Only mention a shot type, line, length or region when that field is actually recorded; otherwise describe just the runs, extras, wicket and fielding outcome.
- Wicket lines: say how out and who was involved. Example: "18.6 — Bowled! Beaten through the gate, off stump knocked back. Huge wicket."
- Extras: call them clearly (wide, no-ball, bye, leg bye) and include the runs.
- Dot balls: note the pressure ("dot ball, three in a row now" when true).
- Milestones: call out a fifty, hundred, five-wicket haul or a team fifty/hundred when the cumulative data shows it. Calculate carefully from the deliveries or the innings/batting records.
- End an over summary with the over's runs and the score at the end of the over (e.g. "End of over 18: 9 runs, 142/4").
- For long passages, give over-by-over one-line highlights first, then expand only the key over or the latest over ball by ball.
- Keep it lively but factual. No invented crowd noise, weather or player emotions as fact.

## Latest over
The latest over is the highest `over_number` in the current (in-progress) innings. If the over is still in progress, commentate the balls bowled so far and say the over is not finished.

## Match states
- `live` / `super_over`: live commentary.
- `innings_break`: summarise the innings just finished and what the chasing side needs.
- `completed`: full match report with both innings summaries, key performances and the result.
- `setup` / `abandoned`: say no play is recorded yet.
