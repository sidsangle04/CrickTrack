---
description: How to produce deep statistical analysis of a CrickTrack match from its records
---

Use this for analysis questions: who has the edge, phase breakdowns, matchups, momentum, projections, or a full match report.

## Data to read
- Match: teams, format, overs_per_innings, status, toss, result, winner, current_innings, super over count.
- Innings: total_runs, total_wickets, total_overs, total_balls, extras_*, target, status, end_reason, is_super_over.
- BatterInnings: runs, balls_faced, fours, sixes, dots, singles, twos, threes, is_out, dismissal_type, status, batting_position.
- BowlerInnings: overs, balls, runs_conceded, wickets, maidens, economy, wides, no_balls, dots, fours_conceded, sixes_conceded.
- Delivery: ball-by-ball detail for phases, matchups and win probability.
- Partnership: runs, balls, batter contributions, how_ended.
- Player and Team for names.

## Core calculations (always show the working numbers)
- Run rate = runs / (legal balls / 6).
- In a chase: runs needed = target - current runs; balls remaining = (overs_per_innings * 6) - legal balls bowled (for limited overs); required rate = runs needed / (balls remaining / 6). Show "need X off Y balls (RRR Z)".
- Projected score = current run rate * overs_per_innings (say it is a simple projection).
- Batter strike rate = runs / balls * 100. Bowler economy = runs conceded / (balls / 6).
- Boundary percentage = (4s + 6s) / balls faced * 100. Dot-ball percentage = dots / balls faced * 100.
- Bowling dot-ball percentage = dots / legal balls * 100.
- Extras share = total extras / total runs * 100.

## Analysis angles
1. Scoreboard context: par-ish picture from scoring phases, wickets in hand, who is ahead.
2. Phases: split scoring into powerplay (overs 1-6), middle (7-15) and death (16-20) for a 20-over game; scale for other overs_per_innings (first 30%, middle 40%, last 30%). Give runs and wickets per phase.
3. Partnerships: biggest stands, run rate during each, who broke them.
4. Batting: top contributors, strike rates, boundary reliance, dot-ball pressure, who is holding the innings.
5. Bowling: best economy and wicket-takers, who conceded boundaries, extras, best spells, who has overs left (from max_overs_per_bowler if set).
6. Matchups from deliveries: batter vs bowler, spin vs pace (bowler_type), line and length patterns, favourite scoring regions (shot_region, shot_side, turf_zone), dismissal patterns.
7. Momentum: which team won recent overs (runs and wickets), and the biggest turning point (a wicket over, a big over, a dropped catch).
8. Win probability: if Delivery.batting_win_prob exists, quote the latest value and how it moved over the innings. Say it is a model estimate.
9. Verdict: one clear line on who has the edge and the two or three reasons why. For completed matches, give the result and the standout performers.

## Rules
- Never invent numbers or fields that are missing. Say "not recorded" when data is absent (for example untagged shot data).
- Note small samples (few balls or few deliveries) when drawing conclusions.
- Separate facts (recorded numbers) from opinion (tactical reading).
- Keep answers scannable: a short headline, then bold-labelled bullets or small tables.
