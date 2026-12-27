CREATE OR REPLACE FUNCTION public.prepare_cricket_delivery() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE m public.matches%ROWTYPE; s public.match_scorecards%ROWTYPE; next_seq integer;
BEGIN
 SELECT * INTO m FROM public.matches WHERE id=NEW.match_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Match not found'; END IF;
 IF m.status <> 'live' OR NEW.innings <> m.current_innings THEN RAISE EXCEPTION 'Match or innings is not open'; END IF;
 IF NEW.batting_team <> m.batting_team OR NEW.bowling_team <> m.bowling_team THEN RAISE EXCEPTION 'Incorrect innings teams'; END IF;
 SELECT * INTO s FROM public.match_scorecards WHERE match_id=NEW.match_id AND innings=NEW.innings;
 SELECT coalesce(max(seq),0)+1 INTO next_seq FROM public.balls WHERE match_id=NEW.match_id;
 IF NEW.seq IS NOT NULL AND NEW.seq <> 0 AND NEW.seq <> next_seq THEN RAISE EXCEPTION 'Sequence must be the next delivery'; END IF;
 NEW.seq := next_seq;
 NEW.over_number := s.legal_balls / 6; NEW.ball_number := s.legal_balls % 6 + 1;
 IF EXISTS (SELECT 1 FROM public.match_players WHERE match_id=NEW.match_id AND team=NEW.batting_team AND name=NEW.batter AND dismissed) THEN RAISE EXCEPTION 'Batter is already dismissed'; END IF;
 IF NEW.wicket THEN
   IF NEW.wicket_type IS NULL THEN RAISE EXCEPTION 'Dismissal type required'; END IF;
   NEW.dismissed_player := coalesce(NEW.dismissed_player,NEW.batter);
   IF EXISTS (SELECT 1 FROM public.match_players WHERE match_id=NEW.match_id AND team=NEW.batting_team AND name=NEW.dismissed_player AND dismissed) THEN RAISE EXCEPTION 'Player is already dismissed'; END IF;
   IF NEW.extra_type='no_ball' AND NEW.wicket_type NOT IN ('run_out','obstructing_field','hit_ball_twice','retired_hurt','retired_out') THEN RAISE EXCEPTION 'Invalid no-ball dismissal'; END IF;
   IF NEW.extra_type='wide' AND NEW.wicket_type NOT IN ('run_out','stumped','hit_wicket','obstructing_field','retired_hurt','retired_out') THEN RAISE EXCEPTION 'Invalid wide dismissal'; END IF;
 END IF;
 RETURN NEW;
END $$;
ALTER TRIGGER a_validate_cricket_delivery_rules ON public.balls RENAME TO z_validate_cricket_delivery_rules;