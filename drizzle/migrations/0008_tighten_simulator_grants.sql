REVOKE ALL ON public.match_simulators FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.match_simulators TO authenticated;