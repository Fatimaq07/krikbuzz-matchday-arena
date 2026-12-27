import type { Database } from '@/integrations/supabase/types';
/** Internal only: future trusted simulator calls this, never a browser-facing write endpoint. */
export async function appendTrustedDelivery(delivery: Pick<Database['public']['Tables']['balls']['Insert'],
  'match_id' | 'innings' | 'batting_team' | 'bowling_team' | 'batter' | 'bowler' | 'batter_runs' | 'extra_runs' | 'extra_type' | 'wicket' | 'wicket_type' | 'dismissed_player' | 'commentary'>) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.from('balls').insert({ ...delivery,
    is_legal: delivery.extra_type !== 'wide' && delivery.extra_type !== 'no_ball',
    // These fields are allocated under a per-match database lock, not by the producer.
    seq: 0, over_number: 0, ball_number: 1,
  }).select().single();
  if (error) throw new Error(`Delivery could not be stored: ${error.message}`);
  return data;
}
