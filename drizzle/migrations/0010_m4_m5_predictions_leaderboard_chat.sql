CREATE FUNCTION public.prediction_bucket(_runs integer) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
 SELECT CASE WHEN _runs <= 5 THEN '0-5' WHEN _runs <= 10 THEN '6-10' ELSE '11+' END
$$;

CREATE FUNCTION public.fan_display_name(_user_id uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT coalesce((
   SELECT CASE WHEN btrim(name) = '' THEN NULL
     ELSE split_part(btrim(name), ' ', 1) || CASE WHEN position(' ' in btrim(name)) > 0
       THEN ' ' || upper(left(split_part(regexp_replace(btrim(name), '\s+', ' ', 'g'), ' ', 2), 1)) || '.' ELSE '' END END
   FROM public.profiles WHERE id = _user_id), 'Fan')
$$;

CREATE TABLE public.predictions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 match_id text NOT NULL REFERENCES public.matches(id),
 innings integer NOT NULL CHECK (innings IN (1,2)),
 over_number integer NOT NULL CHECK (over_number BETWEEN 0 AND 19),
 bucket text NOT NULL CHECK (bucket IN ('0-5','6-10','11+')),
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','won','lost','void')),
 actual_runs integer,
 points integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 settled_at timestamptz,
 UNIQUE (user_id, match_id, innings, over_number)
);
CREATE INDEX predictions_pending_idx ON public.predictions(match_id, innings, over_number) WHERE status = 'pending';
CREATE INDEX predictions_user_idx ON public.predictions(user_id, created_at DESC);
REVOKE ALL ON public.predictions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.predictions TO authenticated, service_role;
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY predictions_read_own ON public.predictions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- The next over nobody has bowled a ball in yet; NULL when the match or innings has none left.
CREATE FUNCTION public.prediction_target(_match_id text) RETURNS TABLE(innings integer, over_number integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT m.current_innings, t.next_over FROM public.matches m
 CROSS JOIN LATERAL (SELECT coalesce(max(b.over_number), -1) + 1 AS next_over FROM public.balls b WHERE b.match_id = m.id AND b.innings = m.current_innings) t
 WHERE m.id = _match_id AND m.status = 'live' AND t.next_over <= 19
$$;

CREATE FUNCTION public.submit_prediction(_match_id text, _bucket text) RETURNS public.predictions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid(); m public.matches%ROWTYPE; target integer; p public.predictions%ROWTYPE;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to make a prediction' USING ERRCODE = '42501'; END IF;
 IF _bucket IS NULL OR _bucket NOT IN ('0-5','6-10','11+') THEN RAISE EXCEPTION 'Choose 0-5, 6-10 or 11+ runs'; END IF;
 -- Same lock as a delivery, so an over cannot start between the check and the save.
 SELECT * INTO m FROM public.matches WHERE id = _match_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Match not found'; END IF;
 IF m.status <> 'live' THEN RAISE EXCEPTION 'This match is complete, so predictions are closed'; END IF;
 SELECT coalesce(max(over_number), -1) + 1 INTO target FROM public.balls WHERE match_id = _match_id AND innings = m.current_innings;
 IF target > 19 THEN RAISE EXCEPTION 'There are no overs left to predict in this innings'; END IF;
 BEGIN
   INSERT INTO public.predictions(user_id, match_id, innings, over_number, bucket)
   VALUES (uid, _match_id, m.current_innings, target, _bucket) RETURNING * INTO p;
 EXCEPTION WHEN unique_violation THEN
   RAISE EXCEPTION 'You have already predicted over % of innings %', target + 1, m.current_innings USING ERRCODE = '23505';
 END;
 RETURN p;
END $$;

CREATE FUNCTION public.settle_cricket_predictions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE runs integer; m public.matches%ROWTYPE;
BEGIN
 IF NEW.is_legal AND NEW.ball_number = 6 THEN
   SELECT coalesce(sum(total_runs), 0) INTO runs FROM public.balls
     WHERE match_id = NEW.match_id AND innings = NEW.innings AND over_number = NEW.over_number;
   -- Only pending predictions are settled, so points can never be awarded twice.
   UPDATE public.predictions SET actual_runs = runs,
     status = CASE WHEN bucket = public.prediction_bucket(runs) THEN 'won' ELSE 'lost' END,
     points = CASE WHEN bucket = public.prediction_bucket(runs) THEN 10 ELSE 0 END, settled_at = now()
   WHERE match_id = NEW.match_id AND innings = NEW.innings AND over_number = NEW.over_number AND status = 'pending';
 END IF;
 SELECT * INTO m FROM public.matches WHERE id = NEW.match_id;
 IF m.status <> 'live' OR m.current_innings <> NEW.innings THEN
   -- The innings ended before these overs were completed.
   UPDATE public.predictions SET status = 'void', settled_at = now()
   WHERE match_id = NEW.match_id AND innings = NEW.innings AND status = 'pending';
 END IF;
 RETURN NULL;
END $$;
CREATE TRIGGER settle_cricket_predictions AFTER INSERT ON public.balls FOR EACH ROW EXECUTE FUNCTION public.settle_cricket_predictions();

CREATE FUNCTION public.get_leaderboard(_match_id text DEFAULT NULL)
RETURNS TABLE(place bigint, display_name text, points bigint, correct bigint, total bigint, accuracy numeric, is_me boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 WITH agg AS (
   SELECT p.user_id, sum(p.points)::bigint AS pts, count(*) FILTER (WHERE p.status = 'won') AS won, count(*) AS settled
   FROM public.predictions p WHERE p.status IN ('won','lost') AND (_match_id IS NULL OR p.match_id = _match_id) GROUP BY p.user_id),
 ranked AS (SELECT a.*, rank() OVER (ORDER BY a.pts DESC, a.won DESC, a.settled ASC) AS rnk FROM agg a)
 SELECT r.rnk, public.fan_display_name(r.user_id), r.pts, r.won, r.settled, round(100.0 * r.won / r.settled, 1),
   coalesce(r.user_id = auth.uid(), false)
 FROM ranked r WHERE r.rnk <= 100 OR r.user_id = auth.uid() ORDER BY r.rnk, 2
$$;

CREATE TABLE public.chat_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 match_id text NOT NULL REFERENCES public.matches(id),
 user_id uuid NOT NULL,
 author_name text NOT NULL,
 body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 280),
 created_at timestamptz NOT NULL DEFAULT now(),
 deleted_at timestamptz,
 deleted_by uuid
);
CREATE INDEX chat_messages_match_idx ON public.chat_messages(match_id, created_at DESC);
CREATE INDEX chat_messages_user_idx ON public.chat_messages(user_id, created_at DESC);
CREATE TABLE public.chat_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 message_id uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
 reporter_id uuid NOT NULL,
 reason text NOT NULL DEFAULT '' CHECK (char_length(reason) <= 200),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (message_id, reporter_id)
);
REVOKE ALL ON public.chat_messages, public.chat_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.chat_messages, public.chat_reports TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_reports ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.get_chat_messages(_match_id text)
RETURNS TABLE(id uuid, author_name text, body text, created_at timestamptz, is_mine boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to read the match chat' USING ERRCODE = '42501'; END IF;
 RETURN QUERY SELECT x.id, x.author_name, x.body, x.created_at, x.user_id = uid FROM (
   SELECT c.* FROM public.chat_messages c WHERE c.match_id = _match_id AND c.deleted_at IS NULL
   ORDER BY c.created_at DESC LIMIT 100) x ORDER BY x.created_at;
END $$;

CREATE FUNCTION public.send_chat_message(_match_id text, _body text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid(); clean text; new_id uuid;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to send a message' USING ERRCODE = '42501'; END IF;
 clean := btrim(regexp_replace(coalesce(_body, ''), '\s+', ' ', 'g'));
 IF char_length(clean) < 1 THEN RAISE EXCEPTION 'Write a message first'; END IF;
 IF char_length(clean) > 280 THEN RAISE EXCEPTION 'Messages can be up to 280 characters'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.matches WHERE id = _match_id) THEN RAISE EXCEPTION 'Match not found'; END IF;
 -- One sender at a time, so parallel requests cannot slip past the limits below.
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text, 0));
 IF (SELECT count(*) FROM public.chat_messages WHERE user_id = uid AND created_at > now() - interval '10 seconds') >= 5 THEN
   RAISE EXCEPTION 'You are sending messages too quickly. Wait a few seconds and try again.';
 END IF;
 IF EXISTS (SELECT 1 FROM public.chat_messages WHERE user_id = uid AND match_id = _match_id AND body = clean AND created_at > now() - interval '30 seconds') THEN
   RAISE EXCEPTION 'You just sent that message.';
 END IF;
 INSERT INTO public.chat_messages(match_id, user_id, author_name, body)
 VALUES (_match_id, uid, public.fan_display_name(uid), clean) RETURNING id INTO new_id;
 RETURN new_id;
END $$;

CREATE FUNCTION public.report_chat_message(_message_id uuid, _reason text DEFAULT '') RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid(); owner uuid;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to report a message' USING ERRCODE = '42501'; END IF;
 SELECT user_id INTO owner FROM public.chat_messages WHERE id = _message_id AND deleted_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'That message is no longer available'; END IF;
 IF owner = uid THEN RAISE EXCEPTION 'You cannot report your own message'; END IF;
 INSERT INTO public.chat_reports(message_id, reporter_id, reason)
 VALUES (_message_id, uid, left(btrim(coalesce(_reason, '')), 200)) ON CONFLICT (message_id, reporter_id) DO NOTHING;
END $$;

CREATE FUNCTION public.moderate_chat_message(_message_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
 IF uid IS NULL OR NOT public.has_role(uid, 'admin'::public.app_role) THEN
   RAISE EXCEPTION 'Admin access is required' USING ERRCODE = '42501';
 END IF;
 UPDATE public.chat_messages SET deleted_at = now(), deleted_by = uid WHERE id = _message_id AND deleted_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'That message is no longer available'; END IF;
END $$;

CREATE FUNCTION public.get_chat_reports()
RETURNS TABLE(message_id uuid, match_id text, author_name text, body text, created_at timestamptz, reports bigint, latest_reason text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
 IF uid IS NULL OR NOT public.has_role(uid, 'admin'::public.app_role) THEN
   RAISE EXCEPTION 'Admin access is required' USING ERRCODE = '42501';
 END IF;
 RETURN QUERY SELECT c.id, c.match_id, c.author_name, c.body, c.created_at, count(r.id),
   (array_agg(r.reason ORDER BY r.created_at DESC))[1]
 FROM public.chat_messages c JOIN public.chat_reports r ON r.message_id = c.id
 WHERE c.deleted_at IS NULL GROUP BY c.id ORDER BY count(r.id) DESC, c.created_at DESC LIMIT 50;
END $$;

CREATE FUNCTION public.broadcast_chat_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 PERFORM realtime.send(jsonb_build_object('match_id', NEW.match_id), 'chat', 'chat:' || NEW.match_id, true);
 RETURN NULL;
END $$;
CREATE TRIGGER broadcast_chat_change AFTER INSERT OR UPDATE ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION public.broadcast_chat_change();

CREATE POLICY krikbuzz_chat_topics_read ON realtime.messages FOR SELECT TO authenticated
 USING ((SELECT realtime.topic()) ~ '^chat:[A-Za-z0-9_-]{1,100}$');

REVOKE EXECUTE ON FUNCTION public.prediction_bucket(integer), public.fan_display_name(uuid), public.prediction_target(text),
 public.submit_prediction(text,text), public.settle_cricket_predictions(), public.get_leaderboard(text),
 public.get_chat_messages(text), public.send_chat_message(text,text), public.report_chat_message(uuid,text),
 public.moderate_chat_message(uuid), public.get_chat_reports(), public.broadcast_chat_change()
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prediction_target(text), public.submit_prediction(text,text),
 public.get_chat_messages(text), public.send_chat_message(text,text), public.report_chat_message(uuid,text),
 public.moderate_chat_message(uuid), public.get_chat_reports() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text) TO anon, authenticated;