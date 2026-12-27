/** Pure scoring rules shared by trusted delivery producers. Database triggers remain authoritative. */
export type ExtraType = 'wide' | 'no_ball' | 'bye' | 'leg_bye' | null;
export type Dismissal = 'bowled' | 'caught' | 'lbw' | 'stumped' | 'hit_wicket' | 'run_out' | 'obstructing_field' | 'hit_ball_twice' | 'retired_out' | 'retired_hurt' | null;
export interface DeliveryScore {
  batter_runs: number;
  extra_runs: number;
  extra_type: ExtraType;
  wicket: boolean;
  wicket_type: Dismissal;
}
export interface ScoreTotals { total_runs: number; wickets: number; legal_balls: number }
export function scoreDelivery(previous: ScoreTotals, ball: DeliveryScore, freeHit = false) {
  if (!Number.isInteger(ball.batter_runs) || ball.batter_runs < 0 || ball.batter_runs > 6 ||
      !Number.isInteger(ball.extra_runs) || ball.extra_runs < 0 || ball.extra_runs > 7) throw new Error('Invalid runs');
  if ((ball.extra_type === null) !== (ball.extra_runs === 0)) throw new Error('Invalid extras');
  if (ball.extra_type !== null && ball.extra_type !== 'no_ball' && ball.batter_runs !== 0) throw new Error('Extras cannot also be batter runs');
  if (ball.wicket !== (ball.wicket_type !== null)) throw new Error('Invalid dismissal');
  const restricted = ['run_out', 'obstructing_field', 'hit_ball_twice', 'retired_out', 'retired_hurt'];
  const wideDismissals = ['run_out', 'stumped', 'hit_wicket', 'obstructing_field', 'retired_out', 'retired_hurt'];
  if (ball.wicket && ((freeHit || ball.extra_type === 'no_ball') && !restricted.includes(ball.wicket_type ?? '') ||
      ball.extra_type === 'wide' && !wideDismissals.includes(ball.wicket_type ?? ''))) throw new Error('Invalid dismissal on illegal delivery or free hit');
  const is_legal = ball.extra_type !== 'wide' && ball.extra_type !== 'no_ball';
  const total_runs = previous.total_runs + ball.batter_runs + ball.extra_runs;
  const wickets = previous.wickets + Number(ball.wicket && ball.wicket_type !== 'retired_hurt');
  const legal_balls = previous.legal_balls + Number(is_legal);
  if (wickets > 10 || legal_balls > 120) throw new Error('Innings limit exceeded');
  return { total_runs, wickets, legal_balls, overs: `${Math.floor(legal_balls / 6)}.${legal_balls % 6}`,
    run_rate: legal_balls === 0 ? 0 : Math.round(total_runs * 6 / legal_balls * 100) / 100,
    is_legal, bowler_wicket: ball.wicket && ['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket'].includes(ball.wicket_type ?? '') };
}
export function inningsState(innings: 1 | 2, score: ScoreTotals, firstInningsRuns = 0) {
  if (innings === 2 && (score.total_runs > firstInningsRuns || score.legal_balls >= 120 || score.wickets >= 10)) return 'completed';
  if (innings === 1 && (score.legal_balls >= 120 || score.wickets >= 10)) return 'second_innings';
  return 'live';
}
