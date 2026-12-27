CREATE OR REPLACE FUNCTION public.prepare_cricket_delivery() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE m public.matches%ROWTYPE; next_seq integer; prior_legal integer;
BEGIN
 SELECT * INTO m FROM public.matches WHERE id=NEW.match_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Match not found'; END IF;
 IF m.status <> 'live' OR NEW.innings <> m.current_innings THEN RAISE EXCEPTION 'Match or innings is not open'; END IF;
 IF NEW.batting_team <> m.batting_team OR NEW.bowling_team <> m.bowling_team THEN RAISE EXCEPTION 'Incorrect innings teams'; END IF;
 SELECT coalesce(max(seq),0)+1 INTO next_seq FROM public.balls WHERE match_id=NEW.match_id;
 IF NEW.seq IS NOT NULL AND NEW.seq <> 0 AND NEW.seq <> next_seq THEN RAISE EXCEPTION 'Sequence must be the next delivery'; END IF;
 NEW.seq := next_seq;
 -- BEFORE row triggers see prior inserted rows; AFTER scoring may not yet have updated the scorecard during a batch.
 SELECT count(*) FILTER (WHERE is_legal) INTO prior_legal FROM public.balls WHERE match_id=NEW.match_id AND innings=NEW.innings;
 IF prior_legal >= 120 OR (SELECT count(*) FROM public.balls WHERE match_id=NEW.match_id AND innings=NEW.innings AND wicket AND wicket_type <> 'retired_hurt') >= 10 THEN RAISE EXCEPTION 'Innings limit exceeded'; END IF;
 NEW.over_number := prior_legal / 6; NEW.ball_number := prior_legal % 6 + 1;
 IF EXISTS (SELECT 1 FROM public.match_players WHERE match_id=NEW.match_id AND team=NEW.batting_team AND name=NEW.batter AND dismissed) OR EXISTS (SELECT 1 FROM public.balls WHERE match_id=NEW.match_id AND innings=NEW.innings AND wicket AND wicket_type <> 'retired_hurt' AND dismissed_player=NEW.batter) THEN RAISE EXCEPTION 'Batter is already dismissed'; END IF;
 IF NEW.wicket THEN
   IF NEW.wicket_type IS NULL THEN RAISE EXCEPTION 'Dismissal type required'; END IF;
   NEW.dismissed_player := coalesce(NEW.dismissed_player,NEW.batter);
   IF EXISTS (SELECT 1 FROM public.match_players WHERE match_id=NEW.match_id AND team=NEW.batting_team AND name=NEW.dismissed_player AND dismissed) OR EXISTS (SELECT 1 FROM public.balls WHERE match_id=NEW.match_id AND innings=NEW.innings AND wicket AND wicket_type <> 'retired_hurt' AND dismissed_player=NEW.dismissed_player) THEN RAISE EXCEPTION 'Player is already dismissed'; END IF;
   IF NEW.extra_type='no_ball' AND NEW.wicket_type NOT IN ('run_out','obstructing_field','hit_ball_twice','retired_hurt','retired_out') THEN RAISE EXCEPTION 'Invalid no-ball dismissal'; END IF;
   IF NEW.extra_type='wide' AND NEW.wicket_type NOT IN ('run_out','stumped','hit_wicket','obstructing_field','retired_hurt','retired_out') THEN RAISE EXCEPTION 'Invalid wide dismissal'; END IF;
 END IF;
 RETURN NEW;
END $$;
DO $$ BEGIN
 PERFORM 1 FROM public.matches WHERE id='demo' FOR UPDATE;
 IF (SELECT md5(string_agg(row_to_json(b)::text,'|' ORDER BY seq)) FROM public.balls b WHERE match_id='demo') <> '56abb7c26fa97eb7b6a5c1a491d9fc01' THEN RAISE EXCEPTION 'Demo seed fingerprint changed; refusing history repair'; END IF;
 IF (SELECT count(*) FROM public.balls WHERE match_id='demo' AND commentary LIKE 'Sample:%' AND created_at='2026-12-27 06:10:38.63269+00') <> 14 THEN RAISE EXCEPTION 'Not exclusively the known generated seed'; END IF;
 ALTER TABLE public.balls DISABLE TRIGGER immutable_cricket_history;
 WITH numbered AS (SELECT id,coalesce(sum(is_legal::integer) OVER (PARTITION BY match_id,innings ORDER BY seq ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0)::integer n FROM public.balls WHERE match_id='demo')
 UPDATE public.balls b SET over_number=n.n/6,ball_number=n.n%6+1 FROM numbered n WHERE b.id=n.id;
 ALTER TABLE public.balls ENABLE TRIGGER immutable_cricket_history;
END $$;