DROP POLICY IF EXISTS matches_public_read ON public.matches;
DROP POLICY IF EXISTS match_players_public_read ON public.match_players;
DROP POLICY IF EXISTS match_scorecards_public_read ON public.match_scorecards;

REVOKE ALL ON public.matches, public.match_players, public.match_scorecards FROM anon, authenticated;
GRANT SELECT ON public.matches, public.match_players, public.match_scorecards TO service_role;