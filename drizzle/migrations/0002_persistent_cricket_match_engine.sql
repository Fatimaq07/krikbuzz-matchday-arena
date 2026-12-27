CREATE TABLE public.matches (
 id text PRIMARY KEY, name text NOT NULL, team1 text NOT NULL, team2 text NOT NULL,
 status text NOT NULL DEFAULT 'live' CHECK (status IN ('live','completed')),
 current_innings integer NOT NULL DEFAULT 1 CHECK (current_innings IN (1,2)),
 batting_team text NOT NULL, bowling_team text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (team1 <> team2), CHECK (batting_team <> bowling_team),
 CHECK (batting_team IN (team1,team2) AND bowling_team IN (team1,team2))
);
CREATE TABLE public.match_players (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), match_id text NOT NULL REFERENCES public.matches(id),
 team text NOT NULL, name text NOT NULL, role text NOT NULL,
 batting_runs integer NOT NULL DEFAULT 0, balls_faced integer NOT NULL DEFAULT 0,
 fours integer NOT NULL DEFAULT 0, sixes integer NOT NULL DEFAULT 0, dismissed boolean NOT NULL DEFAULT false,
 bowling_legal_balls integer NOT NULL DEFAULT 0, runs_conceded integer NOT NULL DEFAULT 0, bowling_wickets integer NOT NULL DEFAULT 0,
 UNIQUE (match_id,team,name)
);
CREATE TABLE public.match_scorecards (
 match_id text NOT NULL REFERENCES public.matches(id), innings integer NOT NULL CHECK (innings IN (1,2)),
 batting_team text NOT NULL, bowling_team text NOT NULL,
 total_runs integer NOT NULL DEFAULT 0 CHECK (total_runs >= 0),
 wickets integer NOT NULL DEFAULT 0 CHECK (wickets BETWEEN 0 AND 10),
 legal_balls integer NOT NULL DEFAULT 0 CHECK (legal_balls BETWEEN 0 AND 120),
 overs text GENERATED ALWAYS AS ((legal_balls / 6)::text || '.' || (legal_balls % 6)::text) STORED,
 run_rate numeric GENERATED ALWAYS AS (CASE WHEN legal_balls = 0 THEN 0::numeric ELSE round(total_runs * 6.0 / legal_balls, 2) END) STORED,
 updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (match_id,innings)
);
CREATE TABLE public.balls (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), match_id text NOT NULL REFERENCES public.matches(id),
 innings integer NOT NULL CHECK (innings IN (1,2)), seq integer NOT NULL,
 over_number integer NOT NULL, ball_number integer NOT NULL,
 batting_team text NOT NULL, bowling_team text NOT NULL, batter text NOT NULL, bowler text NOT NULL,
 batter_runs integer NOT NULL DEFAULT 0 CHECK (batter_runs BETWEEN 0 AND 6),
 extra_runs integer NOT NULL DEFAULT 0 CHECK (extra_runs BETWEEN 0 AND 7),
 total_runs integer GENERATED ALWAYS AS (batter_runs + extra_runs) STORED,
 wicket boolean NOT NULL DEFAULT false, wicket_type text,
 dismissed_player text, extra_type text CHECK (extra_type IN ('wide','no_ball','bye','leg_bye')),
 is_legal boolean NOT NULL DEFAULT true, commentary text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (match_id,seq), FOREIGN KEY (match_id,innings) REFERENCES public.match_scorecards(match_id,innings),
 FOREIGN KEY (match_id,batting_team,batter) REFERENCES public.match_players(match_id,team,name),
 FOREIGN KEY (match_id,bowling_team,bowler) REFERENCES public.match_players(match_id,team,name),
 FOREIGN KEY (match_id,batting_team,dismissed_player) REFERENCES public.match_players(match_id,team,name),
 CHECK (seq > 0), CHECK (over_number BETWEEN 0 AND 19), CHECK (ball_number BETWEEN 1 AND 6),
 CHECK ((extra_type IS NULL AND extra_runs = 0) OR (extra_type IS NOT NULL AND extra_runs > 0)),
 CHECK (is_legal = (extra_type IS DISTINCT FROM 'wide' AND extra_type IS DISTINCT FROM 'no_ball')),
 CHECK (extra_type IS NULL OR extra_type = 'no_ball' OR batter_runs = 0),
 CHECK ((wicket AND wicket_type IN ('bowled','caught','lbw','stumped','hit_wicket','run_out','obstructing_field','hit_ball_twice','retired_out','retired_hurt')) OR (NOT wicket AND wicket_type IS NULL AND dismissed_player IS NULL))
);
CREATE INDEX balls_match_innings_seq_idx ON public.balls(match_id,innings,seq);
CREATE INDEX balls_batter_idx ON public.balls(match_id,batting_team,batter);
CREATE INDEX balls_bowler_idx ON public.balls(match_id,bowling_team,bowler);
CREATE INDEX balls_dismissed_player_idx ON public.balls(match_id,batting_team,dismissed_player);
GRANT SELECT ON public.matches,public.match_players,public.match_scorecards,public.balls TO anon,authenticated;
GRANT ALL ON public.matches,public.match_players,public.match_scorecards TO service_role;
GRANT SELECT,INSERT ON public.balls TO service_role;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON public.balls FROM anon,authenticated,service_role;
GRANT INSERT ON public.balls TO service_role;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_scorecards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.balls ENABLE ROW LEVEL SECURITY;
CREATE POLICY matches_public_read ON public.matches FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY match_players_public_read ON public.match_players FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY match_scorecards_public_read ON public.match_scorecards FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY balls_public_read ON public.balls FOR SELECT TO anon,authenticated USING (true);
CREATE FUNCTION public.prepare_cricket_delivery() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE m public.matches%ROWTYPE; s public.match_scorecards%ROWTYPE; next_seq integer;
BEGIN
 SELECT * INTO m FROM public.matches WHERE id=NEW.match_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Match not found'; END IF;
 IF m.status <> 'live' OR NEW.innings <> m.current_innings THEN RAISE EXCEPTION 'Match or innings is not open'; END IF;
 IF NEW.batting_team <> m.batting_team OR NEW.bowling_team <> m.bowling_team THEN RAISE EXCEPTION 'Incorrect innings teams'; END IF;
 SELECT * INTO s FROM public.match_scorecards WHERE match_id=NEW.match_id AND innings=NEW.innings;
 SELECT coalesce(max(seq),0)+1 INTO next_seq FROM public.balls WHERE match_id=NEW.match_id;
 IF NEW.seq IS NOT NULL AND NEW.seq <> next_seq THEN RAISE EXCEPTION 'Sequence must be the next delivery'; END IF;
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
CREATE FUNCTION public.apply_cricket_delivery() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE s public.match_scorecards%ROWTYPE; first_runs integer; counts_wicket boolean; bowler_wicket boolean;
BEGIN
 counts_wicket := NEW.wicket AND NEW.wicket_type <> 'retired_hurt';
 bowler_wicket := counts_wicket AND NEW.wicket_type IN ('bowled','caught','lbw','stumped','hit_wicket');
 UPDATE public.match_scorecards SET total_runs=total_runs+NEW.total_runs, wickets=wickets+counts_wicket::integer,
 legal_balls=legal_balls+NEW.is_legal::integer,updated_at=now() WHERE match_id=NEW.match_id AND innings=NEW.innings RETURNING * INTO s;
 UPDATE public.match_players SET batting_runs=batting_runs+NEW.batter_runs,
 balls_faced=balls_faced+(NEW.extra_type IS DISTINCT FROM 'wide')::integer,
 fours=fours+(NEW.batter_runs=4)::integer,sixes=sixes+(NEW.batter_runs=6)::integer
 WHERE match_id=NEW.match_id AND team=NEW.batting_team AND name=NEW.batter;
 UPDATE public.match_players SET bowling_legal_balls=bowling_legal_balls+NEW.is_legal::integer,
 runs_conceded=runs_conceded+NEW.batter_runs+CASE WHEN NEW.extra_type IN ('wide','no_ball') THEN NEW.extra_runs ELSE 0 END,
 bowling_wickets=bowling_wickets+bowler_wicket::integer WHERE match_id=NEW.match_id AND team=NEW.bowling_team AND name=NEW.bowler;
 IF counts_wicket THEN UPDATE public.match_players SET dismissed=true WHERE match_id=NEW.match_id AND team=NEW.batting_team AND name=NEW.dismissed_player; END IF;
 SELECT total_runs INTO first_runs FROM public.match_scorecards WHERE match_id=NEW.match_id AND innings=1;
 IF NEW.innings=2 AND (s.total_runs > first_runs OR s.legal_balls=120 OR s.wickets=10) THEN
   UPDATE public.matches SET status='completed',updated_at=now() WHERE id=NEW.match_id;
 ELSIF NEW.innings=1 AND (s.legal_balls=120 OR s.wickets=10) THEN
   UPDATE public.matches SET current_innings=2,batting_team=bowling_team,bowling_team=batting_team,updated_at=now() WHERE id=NEW.match_id;
 ELSE UPDATE public.matches SET updated_at=now() WHERE id=NEW.match_id;
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION public.reject_cricket_history_change() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN RAISE EXCEPTION 'Delivery history is append-only'; END $$;
REVOKE EXECUTE ON FUNCTION public.prepare_cricket_delivery(),public.apply_cricket_delivery(),public.reject_cricket_history_change() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_cricket_delivery(),public.apply_cricket_delivery(),public.reject_cricket_history_change() TO service_role;
CREATE TRIGGER prepare_cricket_delivery BEFORE INSERT ON public.balls FOR EACH ROW EXECUTE FUNCTION public.prepare_cricket_delivery();
CREATE TRIGGER apply_cricket_delivery AFTER INSERT ON public.balls FOR EACH ROW EXECUTE FUNCTION public.apply_cricket_delivery();
CREATE TRIGGER immutable_cricket_history BEFORE UPDATE OR DELETE ON public.balls FOR EACH ROW EXECUTE FUNCTION public.reject_cricket_history_change();
CREATE TRIGGER immutable_cricket_history_truncate BEFORE TRUNCATE ON public.balls FOR EACH STATEMENT EXECUTE FUNCTION public.reject_cricket_history_change();
INSERT INTO public.matches(id,name,team1,team2,batting_team,bowling_team) VALUES ('demo','India vs Australia · Demo T20','India','Australia','India','Australia') ON CONFLICT (id) DO NOTHING;
INSERT INTO public.match_scorecards(match_id,innings,batting_team,bowling_team) VALUES ('demo',1,'India','Australia'),('demo',2,'Australia','India') ON CONFLICT DO NOTHING;
INSERT INTO public.match_players(match_id,team,name,role) VALUES
 ('demo','India','Rohit Sharma','batter'),('demo','India','Yashasvi Jaiswal','batter'),('demo','India','Virat Kohli','batter'),('demo','India','Suryakumar Yadav','batter'),('demo','India','Rishabh Pant','wicketkeeper'),('demo','India','Hardik Pandya','all_rounder'),('demo','India','Ravindra Jadeja','all_rounder'),('demo','India','Axar Patel','all_rounder'),('demo','India','Kuldeep Yadav','bowler'),('demo','India','Jasprit Bumrah','bowler'),('demo','India','Arshdeep Singh','bowler'),
 ('demo','Australia','Travis Head','batter'),('demo','Australia','Matthew Short','all_rounder'),('demo','Australia','Mitchell Marsh','all_rounder'),('demo','Australia','Glenn Maxwell','all_rounder'),('demo','Australia','Marcus Stoinis','all_rounder'),('demo','Australia','Tim David','batter'),('demo','Australia','Josh Inglis','wicketkeeper'),('demo','Australia','Pat Cummins','bowler'),('demo','Australia','Mitchell Starc','bowler'),('demo','Australia','Adam Zampa','bowler'),('demo','Australia','Josh Hazlewood','bowler') ON CONFLICT DO NOTHING;