REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (name) ON public.profiles TO authenticated;
REVOKE ALL ON TABLE public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;