import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { z } from 'zod';

function publicClient() {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Match service is not configured');
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}
const idSchema = z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);
const response = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

/** Public read-only cricket records; no profile or account information is selected. */
export async function cricketApi(kind: 'matches' | 'match' | 'balls', request: Request, id?: string) {
  if (kind !== 'matches' && !idSchema.safeParse(id).success) return response({ error: 'Invalid match ID' }, 400);
  const cursor = new URL(request.url).searchParams.get('since') ?? '0';
  if (kind === 'balls' && (!/^\d+$/.test(cursor) || !Number.isSafeInteger(Number(cursor)) || Number(cursor) > 2147483647)) {
    return response({ error: 'since must be a non-negative integer sequence number' }, 400);
  }
  try {
    const db = publicClient();
    if (kind === 'matches') {
      const { data, error } = await db.from('matches').select('id,name,team1,team2,status,current_innings,batting_team,bowling_team,created_at,updated_at').order('id').limit(100);
      if (error) throw error;
      return response({ matches: data });
    }
    const { data: match, error } = await db.from('matches').select('*').eq('id', id!).maybeSingle();
    if (error) throw error;
    if (!match) return response({ error: 'Match not found' }, 404);
    if (kind === 'balls') {
      // Keyset pagination: clients continue with the final sequence; short pages never mean end of history.
      const { data, error: ballsError } = await db.from('balls').select('*').eq('match_id', match.id).gt('seq', Number(cursor)).order('seq', { ascending: true }).limit(200);
      if (ballsError) throw ballsError;
      return response({ balls: data });
    }
    const { data: scorecards, error: scoreError } = await db.from('match_scorecards').select('*').eq('match_id', match.id).order('innings');
    if (scoreError) throw scoreError;
    const { data: players, error: playerError } = await db.from('match_players').select('*').eq('match_id', match.id).order('team').order('name');
    if (playerError) throw playerError;
    return response({ match, scorecard: scorecards.find(s => s.innings === match.current_innings) ?? null, scorecards, players });
  } catch (error) {
    console.error('Cricket read failed', error);
    return response({ error: 'Match service is temporarily unavailable' }, 503);
  }
}
