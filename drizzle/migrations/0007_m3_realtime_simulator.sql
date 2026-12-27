ALTER TABLE public.match_players ADD COLUMN batting_order integer;
UPDATE public.match_players p SET batting_order = o.n
FROM (VALUES
 ('India','Rohit Sharma',1),('India','Yashasvi Jaiswal',2),('India','Virat Kohli',3),('India','Suryakumar Yadav',4),('India','Rishabh Pant',5),('India','Hardik Pandya',6),('India','Ravindra Jadeja',7),('India','Axar Patel',8),('India','Kuldeep Yadav',9),('India','Jasprit Bumrah',10),('India','Arshdeep Singh',11),
 ('Australia','Travis Head',1),('Australia','Matthew Short',2),('Australia','Mitchell Marsh',3),('Australia','Glenn Maxwell',4),('Australia','Marcus Stoinis',5),('Australia','Tim David',6),('Australia','Josh Inglis',7),('Australia','Pat Cummins',8),('Australia','Mitchell Starc',9),('Australia','Adam Zampa',10),('Australia','Josh Hazlewood',11)
) AS o(team,name,n)
WHERE p.match_id='demo' AND p.team=o.team AND p.name=o.name;

CREATE TABLE public.match_simulators (
 match_id text PRIMARY KEY REFERENCES public.matches(id) CHECK (match_id = 'demo'),
 status text NOT NULL DEFAULT 'stopped' CHECK (status IN ('stopped','running','paused','finished')),
 generation integer NOT NULL DEFAULT 0,
 innings integer, striker text, non_striker text, bowler text, bowler_over integer,
 deliveries_generated integer NOT NULL DEFAULT 0,
 last_delivery_at timestamptz, last_error text,
 updated_by uuid, updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.match_simulators TO authenticated, service_role;
ALTER TABLE public.match_simulators ENABLE ROW LEVEL SECURITY;
CREATE POLICY match_simulators_admin_read ON public.match_simulators FOR SELECT TO authenticated
 USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
INSERT INTO public.match_simulators(match_id) VALUES ('demo');

CREATE FUNCTION public.next_cricket_batter(_match_id text, _team text, _exclude text[]) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT name FROM public.match_players
 WHERE match_id=_match_id AND team=_team AND NOT dismissed AND name <> ALL(_exclude)
 ORDER BY batting_order NULLS LAST, name LIMIT 1
$$;

CREATE FUNCTION public.broadcast_cricket_delivery() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 -- Sent in the inserting transaction, so listeners only hear about committed deliveries.
 PERFORM realtime.send(jsonb_build_object('match_id',NEW.match_id,'seq',NEW.seq,'innings',NEW.innings),'delivery','match:'||NEW.match_id,true);
 RETURN NULL;
END $$;
CREATE TRIGGER broadcast_cricket_delivery AFTER INSERT ON public.balls FOR EACH ROW EXECUTE FUNCTION public.broadcast_cricket_delivery();

CREATE POLICY krikbuzz_match_topics_read ON realtime.messages FOR SELECT TO authenticated
 USING ((SELECT realtime.topic()) ~ '^match:[A-Za-z0-9_-]{1,100}$');

-- Returns: delivered | too_soon | not_running | superseded | finished | failed
CREATE FUNCTION public.run_cricket_simulator_tick(_match_id text, _generation integer) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
 sim public.match_simulators%ROWTYPE; m public.matches%ROWTYPE;
 lb public.balls%ROWTYPE; nb public.balls%ROWTYPE; has_last boolean;
 legal_count integer; cur_over integer; free_hit boolean; prev_bowler text;
 r double precision; r2 double precision;
 v_runs integer := 0; v_extra integer := 0; v_extra_type text; v_wicket boolean := false; v_wtype text; v_text text;
 runs_run integer; tmp text; old_striker text;
BEGIN
 -- The row lock makes concurrent callers queue, so a match never gets two deliveries from one moment.
 SELECT * INTO sim FROM public.match_simulators WHERE match_id=_match_id FOR UPDATE;
 IF NOT FOUND THEN RETURN 'not_running'; END IF;
 IF sim.generation <> _generation THEN RETURN 'superseded'; END IF;
 IF sim.status = 'finished' THEN RETURN 'finished'; END IF;
 IF sim.status <> 'running' THEN RETURN 'not_running'; END IF;
 IF sim.last_delivery_at IS NOT NULL AND clock_timestamp() - sim.last_delivery_at < interval '2 seconds' THEN RETURN 'too_soon'; END IF;
 SELECT * INTO m FROM public.matches WHERE id=_match_id FOR UPDATE;
 IF m.status <> 'live' THEN
   UPDATE public.match_simulators SET status='finished', updated_at=now() WHERE match_id=_match_id;
   PERFORM realtime.send(jsonb_build_object('match_id',_match_id,'status','finished'),'simulator','match:'||_match_id,true);
   RETURN 'finished';
 END IF;
 IF sim.innings IS DISTINCT FROM m.current_innings THEN
   sim.innings := m.current_innings; sim.striker := NULL; sim.non_striker := NULL; sim.bowler := NULL; sim.bowler_over := NULL;
 END IF;
 SELECT count(*) FILTER (WHERE is_legal) INTO legal_count FROM public.balls WHERE match_id=_match_id AND innings=m.current_innings;
 cur_over := legal_count / 6;
 SELECT * INTO lb FROM public.balls WHERE match_id=_match_id AND innings=m.current_innings ORDER BY seq DESC LIMIT 1;
 has_last := FOUND;

 IF sim.striker IS NULL OR sim.non_striker IS NULL THEN
   IF has_last THEN
     -- Resume from stored history: the last striker and the most recent other batter still in.
     SELECT name INTO sim.striker FROM public.match_players WHERE match_id=_match_id AND team=m.batting_team AND name=lb.batter AND NOT dismissed;
     SELECT b.batter INTO sim.non_striker FROM public.balls b
       JOIN public.match_players p ON p.match_id=b.match_id AND p.team=b.batting_team AND p.name=b.batter AND NOT p.dismissed
       WHERE b.match_id=_match_id AND b.innings=m.current_innings AND b.batter <> lb.batter ORDER BY b.seq DESC LIMIT 1;
   END IF;
   IF sim.striker IS NULL THEN sim.striker := public.next_cricket_batter(_match_id, m.batting_team, ARRAY[coalesce(sim.non_striker,'')]); END IF;
   IF sim.non_striker IS NULL THEN sim.non_striker := public.next_cricket_batter(_match_id, m.batting_team, ARRAY[coalesce(sim.striker,'')]); END IF;
   IF has_last AND sim.striker = lb.batter THEN
     runs_run := CASE WHEN lb.wicket THEN 0 WHEN lb.extra_type='wide' THEN lb.extra_runs-1 WHEN lb.extra_type IN ('bye','leg_bye') THEN lb.extra_runs ELSE lb.batter_runs END;
     IF (runs_run % 2 = 1) <> (lb.is_legal AND lb.ball_number = 6) THEN
       tmp := sim.striker; sim.striker := sim.non_striker; sim.non_striker := tmp;
     END IF;
   END IF;
 END IF;

 IF sim.bowler IS NULL AND has_last AND lb.over_number = cur_over THEN
   sim.bowler := lb.bowler; sim.bowler_over := cur_over;
 ELSIF sim.bowler IS NULL OR sim.bowler_over IS DISTINCT FROM cur_over THEN
   -- A new over: nobody bowls two overs in a row, and nobody bowls more than four.
   prev_bowler := coalesce(sim.bowler, CASE WHEN has_last THEN lb.bowler END);
   sim.bowler := NULL;
   SELECT name INTO sim.bowler FROM public.match_players
     WHERE match_id=_match_id AND team=m.bowling_team AND role IN ('bowler','all_rounder')
       AND name IS DISTINCT FROM prev_bowler AND bowling_legal_balls < 24
     ORDER BY bowling_legal_balls / 6, random() LIMIT 1;
   IF sim.bowler IS NULL THEN
     SELECT name INTO sim.bowler FROM public.match_players
       WHERE match_id=_match_id AND team=m.bowling_team AND name IS DISTINCT FROM prev_bowler
       ORDER BY bowling_legal_balls, random() LIMIT 1;
   END IF;
   sim.bowler_over := cur_over;
 END IF;

 BEGIN
   IF sim.striker IS NULL OR sim.non_striker IS NULL OR sim.bowler IS NULL THEN RAISE EXCEPTION 'No valid players available for the next delivery'; END IF;
   SELECT extra_type = 'no_ball' INTO free_hit FROM public.balls
     WHERE match_id=_match_id AND innings=m.current_innings AND (is_legal OR extra_type='no_ball') ORDER BY seq DESC LIMIT 1;
   free_hit := coalesce(free_hit, false);
   r := random(); r2 := random();
   IF r < 0.030 THEN v_extra_type := 'wide'; v_extra := 1; v_text := 'wide, drifting past the tramline.';
   ELSIF r < 0.045 THEN v_extra_type := 'no_ball'; v_extra := 1;
     v_runs := CASE WHEN r2 < 0.3 THEN 4 WHEN r2 < 0.6 THEN 1 ELSE 0 END;
     v_text := 'no-ball, overstepped' || CASE v_runs WHEN 4 THEN ' and punished for four.' WHEN 1 THEN ', a single taken.' ELSE '.' END || ' Free hit to follow.';
   ELSIF r < 0.060 THEN v_extra_type := CASE WHEN r2 < 0.5 THEN 'bye' ELSE 'leg_bye' END; v_extra := 1;
     v_text := CASE WHEN v_extra_type='bye' THEN 'beats the bat and the keeper, one bye.' ELSE 'off the pad, one leg-bye.' END;
   ELSIF r < 0.105 AND NOT free_hit THEN v_wicket := true;
     v_wtype := CASE WHEN r2 < 0.5 THEN 'caught' WHEN r2 < 0.75 THEN 'bowled' WHEN r2 < 0.9 THEN 'lbw' ELSE 'run_out' END;
     v_text := CASE v_wtype WHEN 'caught' THEN 'OUT! Caught in the deep.' WHEN 'bowled' THEN 'OUT! Bowled, through the gate.' WHEN 'lbw' THEN 'OUT! Trapped lbw in front.' ELSE 'OUT! Run out attempting a single.' END;
   ELSIF r < 0.430 THEN v_text := 'no run, defended back down the pitch.';
   ELSIF r < 0.750 THEN v_runs := 1; v_text := 'one run, worked into the gap.';
   ELSIF r < 0.830 THEN v_runs := 2; v_text := 'two runs, placed square and they come back.';
   ELSIF r < 0.840 THEN v_runs := 3; v_text := 'three runs, pulled up just inside the rope.';
   ELSIF r < 0.950 THEN v_runs := 4; v_text := 'FOUR! Timed through the covers.';
   ELSE v_runs := 6; v_text := 'SIX! Launched over long-on.';
   END IF;
   INSERT INTO public.balls(match_id,innings,over_number,ball_number,batting_team,bowling_team,batter,bowler,batter_runs,extra_runs,extra_type,is_legal,wicket,wicket_type,dismissed_player,commentary)
   VALUES (_match_id,m.current_innings,0,1,m.batting_team,m.bowling_team,sim.striker,sim.bowler,v_runs,v_extra,v_extra_type,
     v_extra_type IS DISTINCT FROM 'wide' AND v_extra_type IS DISTINCT FROM 'no_ball',
     v_wicket,v_wtype,CASE WHEN v_wicket THEN sim.striker END,
     'Simulated: ' || sim.bowler || ' to ' || sim.striker || ', ' || v_text || CASE WHEN free_hit THEN ' (Free hit)' ELSE '' END)
   RETURNING * INTO nb;
 EXCEPTION WHEN OTHERS THEN
   -- The failed delivery is rolled back; the simulator pauses and records why.
   UPDATE public.match_simulators SET status='paused', last_error=SQLERRM, updated_at=now() WHERE match_id=_match_id;
   PERFORM realtime.send(jsonb_build_object('match_id',_match_id,'status','paused'),'simulator','match:'||_match_id,true);
   RETURN 'failed';
 END;

 old_striker := sim.striker;
 runs_run := CASE WHEN v_extra_type='wide' THEN v_extra-1 WHEN v_extra_type IN ('bye','leg_bye') THEN v_extra ELSE v_runs END;
 IF v_wicket THEN
   sim.striker := public.next_cricket_batter(_match_id, m.batting_team, ARRAY[old_striker, sim.non_striker]);
 ELSIF runs_run % 2 = 1 THEN
   tmp := sim.striker; sim.striker := sim.non_striker; sim.non_striker := tmp;
 END IF;
 IF nb.is_legal AND nb.ball_number = 6 THEN
   tmp := sim.striker; sim.striker := sim.non_striker; sim.non_striker := tmp;
 END IF;

 SELECT * INTO m FROM public.matches WHERE id=_match_id;
 IF m.status <> 'live' THEN
   sim.status := 'finished';
   PERFORM realtime.send(jsonb_build_object('match_id',_match_id,'status','finished'),'simulator','match:'||_match_id,true);
 ELSIF m.current_innings <> sim.innings THEN
   sim.innings := m.current_innings; sim.striker := NULL; sim.non_striker := NULL; sim.bowler := NULL; sim.bowler_over := NULL;
 END IF;
 UPDATE public.match_simulators SET status=sim.status, innings=sim.innings, striker=sim.striker, non_striker=sim.non_striker,
   bowler=sim.bowler, bowler_over=sim.bowler_over, deliveries_generated=deliveries_generated+1,
   last_delivery_at=clock_timestamp(), last_error=NULL, updated_at=now()
 WHERE match_id=_match_id;
 RETURN CASE WHEN sim.status='finished' THEN 'finished' ELSE 'delivered' END;
END $$;

CREATE FUNCTION public.control_cricket_simulator(_match_id text, _action text) RETURNS public.match_simulators
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE sim public.match_simulators%ROWTYPE; m public.matches%ROWTYPE; new_status text; uid uuid := auth.uid();
BEGIN
 IF uid IS NULL OR NOT public.has_role(uid, 'admin'::public.app_role) THEN
   RAISE EXCEPTION 'Admin access is required' USING ERRCODE = '42501';
 END IF;
 SELECT * INTO sim FROM public.match_simulators WHERE match_id=_match_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'This match cannot be simulated'; END IF;
 SELECT * INTO m FROM public.matches WHERE id=_match_id FOR UPDATE;
 new_status := CASE
   WHEN _action='start' AND sim.status='stopped' THEN 'running'
   WHEN _action='pause' AND sim.status='running' THEN 'paused'
   WHEN _action='resume' AND sim.status='paused' THEN 'running'
   WHEN _action='stop' AND sim.status IN ('running','paused') THEN 'stopped' END;
 IF new_status IS NULL THEN RAISE EXCEPTION 'Cannot % a simulator that is %', _action, sim.status; END IF;
 IF new_status='running' AND m.status <> 'live' THEN RAISE EXCEPTION 'The match is already completed'; END IF;
 -- Every change gets a new run number, so an earlier run stops at its next delivery attempt.
 UPDATE public.match_simulators SET status=new_status, generation=generation+1, last_error=NULL, updated_by=uid, updated_at=now()
   WHERE match_id=_match_id RETURNING * INTO sim;
 PERFORM realtime.send(jsonb_build_object('match_id',_match_id,'status',new_status),'simulator','match:'||_match_id,true);
 RETURN sim;
END $$;

REVOKE EXECUTE ON FUNCTION public.next_cricket_batter(text,text,text[]), public.broadcast_cricket_delivery(), public.run_cricket_simulator_tick(text,integer), public.control_cricket_simulator(text,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.control_cricket_simulator(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.run_cricket_simulator_tick(text,integer) TO service_role;