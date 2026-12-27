ALTER TABLE public.balls ALTER COLUMN seq SET DEFAULT 0;
CREATE FUNCTION public.validate_cricket_delivery_rules() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE last_extra text;
BEGIN
 IF NEW.seq=0 THEN NEW.seq := NULL; END IF;
 IF NEW.wicket AND NEW.dismissed_player IS NOT NULL AND NEW.dismissed_player <> NEW.batter AND NEW.wicket_type <> 'run_out' THEN RAISE EXCEPTION 'Only run-out may dismiss the non-striker'; END IF;
 SELECT extra_type INTO last_extra FROM public.balls WHERE match_id=NEW.match_id AND innings=NEW.innings AND (is_legal OR extra_type='no_ball') ORDER BY seq DESC LIMIT 1;
 IF last_extra='no_ball' AND NEW.wicket AND NEW.wicket_type NOT IN ('run_out','obstructing_field','hit_ball_twice','retired_hurt','retired_out') THEN RAISE EXCEPTION 'Invalid dismissal on a free hit'; END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.validate_cricket_delivery_rules() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.validate_cricket_delivery_rules() TO service_role;
CREATE TRIGGER a_validate_cricket_delivery_rules BEFORE INSERT ON public.balls FOR EACH ROW EXECUTE FUNCTION public.validate_cricket_delivery_rules();
DO $$
DECLARE s public.match_scorecards%ROWTYPE; i integer; failed boolean;
BEGIN
 BEGIN
 INSERT INTO public.matches(id,name,team1,team2,batting_team,bowling_team) VALUES ('engine_verification','Engine verification','A','B','A','B');
 INSERT INTO public.match_scorecards(match_id,innings,batting_team,bowling_team) VALUES ('engine_verification',1,'A','B'),('engine_verification',2,'B','A');
 INSERT INTO public.match_players(match_id,team,name,role) VALUES ('engine_verification','A','A1','batter'),('engine_verification','A','A2','batter'),('engine_verification','B','B1','bowler');
 INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler,batter_runs) VALUES ('engine_verification',1,'A','B','A1','B1',4);
 INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler,extra_type,extra_runs,is_legal) VALUES ('engine_verification',1,'A','B','A1','B1','wide',1,false);
 INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler,batter_runs,extra_type,extra_runs,is_legal) VALUES ('engine_verification',1,'A','B','A1','B1',2,'no_ball',1,false);
 failed:=false;
 BEGIN INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler,wicket,wicket_type) VALUES ('engine_verification',1,'A','B','A1','B1',true,'caught'); EXCEPTION WHEN OTHERS THEN failed:=true; END;
 IF NOT failed THEN RAISE EXCEPTION 'Free-hit check failed'; END IF;
 INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler,extra_type,extra_runs) VALUES ('engine_verification',1,'A','B','A1','B1','bye',2);
 INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler,wicket,wicket_type,dismissed_player) VALUES ('engine_verification',1,'A','B','A1','B1',true,'run_out','A2');
 SELECT * INTO s FROM public.match_scorecards WHERE match_id='engine_verification' AND innings=1;
 IF s.total_runs<>10 OR s.wickets<>1 OR s.legal_balls<>3 OR s.overs<>'0.3' OR s.run_rate<>20 THEN RAISE EXCEPTION 'Score calculation check failed'; END IF;
 IF (SELECT bowling_wickets FROM public.match_players WHERE match_id='engine_verification' AND name='B1')<>0 OR (SELECT runs_conceded FROM public.match_players WHERE match_id='engine_verification' AND name='B1')<>8 THEN RAISE EXCEPTION 'Bowler statistics check failed'; END IF;
 failed:=false;
 BEGIN UPDATE public.balls SET commentary='overwritten' WHERE match_id='engine_verification'; EXCEPTION WHEN OTHERS THEN failed:=true; END;
 IF NOT failed THEN RAISE EXCEPTION 'Append-only update check failed'; END IF;
 failed:=false;
 BEGIN DELETE FROM public.balls WHERE match_id='engine_verification'; EXCEPTION WHEN OTHERS THEN failed:=true; END;
 IF NOT failed THEN RAISE EXCEPTION 'Append-only delete check failed'; END IF;
 failed:=false;
 BEGIN INSERT INTO public.balls(match_id,innings,seq,batting_team,bowling_team,batter,bowler) VALUES ('engine_verification',1,1,'A','B','A1','B1'); EXCEPTION WHEN OTHERS THEN failed:=true; END;
 IF NOT failed THEN RAISE EXCEPTION 'Sequence check failed'; END IF;
 FOR i IN 4..120 LOOP
 INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler) VALUES ('engine_verification',1,'A','B','A1','B1');
 END LOOP;
 IF (SELECT current_innings FROM public.matches WHERE id='engine_verification')<>2 THEN RAISE EXCEPTION 'Innings transition failed'; END IF;
 INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler,batter_runs) VALUES ('engine_verification',2,'B','A','B1','A1',6);
 INSERT INTO public.balls(match_id,innings,batting_team,bowling_team,batter,bowler,batter_runs) VALUES ('engine_verification',2,'B','A','B1','A1',6);
 IF (SELECT status FROM public.matches WHERE id='engine_verification')<>'completed' THEN RAISE EXCEPTION 'Chase completion failed'; END IF;
 IF (SELECT max(seq) FROM public.balls WHERE match_id='engine_verification')<>124 THEN RAISE EXCEPTION 'Per-match sequence check failed'; END IF;
 RAISE SQLSTATE 'ZX001' USING MESSAGE='Verification passed; roll back test records';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 END;
END $$;