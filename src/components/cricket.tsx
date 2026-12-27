import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  Bell,
  ChevronRight,
  CircleHelp,
  Flame,
  Home,
  MessageCircle,
  Radio,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { AccountMenu } from "./account-menu";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { initialsOf, leaderboardOptions } from "@/lib/fan-data";
import type { MatchData } from "@/lib/cricket-data";
import { StoredMatchCard } from "./match-data";
import stadium from "@/assets/cricket-stadium.asset.json";

export const navigation = [
  { to: "/", label: "Home", icon: Home },
  { to: "/live-matches", label: "Live Matches", icon: Radio },
  { to: "/predictions", label: "Predictions", icon: Target },
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/fan-zone", label: "Fan Zone", icon: MessageCircle },
  { to: "/ask-ai", label: "Ask AI", icon: Sparkles },
] as const;
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Zap size={23} fill="currentColor" />
      </span>
      <span>
        Krikbuzz<span className="brand-live">LIVE</span>
      </span>
    </span>
  );
}
export function AppLayout({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [notifications, setNotifications] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return (
    <div className="app-shell" data-testid={hydrated ? "app-ready" : "app-loading"}>
      <aside className="sidebar">
        <Link to="/" aria-label="Krikbuzz Live home">
          <Brand />
        </Link>
        <p className="nav-caption">THE CRICKET HUB</p>
        <nav aria-label="Main navigation">
          {navigation.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`nav-link ${path === n.to || (n.to === "/live-matches" && path.startsWith("/match/")) ? "active" : ""}`}
            >
              <n.icon size={19} />
              <span>{n.label}</span>
              {n.to === "/live-matches" && <span className="nav-count">1</span>}
              {n.to === "/ask-ai" && <span className="tiny-tag">NEW</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="side-promo">
            <div className="icon-tile">
              <Trophy size={20} />
            </div>
            <strong>
              Your cricket IQ.
              <br />
              Your bragging rights.
            </strong>
            <p>Make your call. Climb the ranks.</p>
            <Link to="/predictions">
              Make a prediction <ArrowRight size={14} />
            </Link>
          </div>
          {isAdmin && (
            <Link className="nav-link" to="/admin">
              <Shield size={17} /> Admin
            </Link>
          )}
          <span className="sidebar-foot">Made for the love of cricket.</span>
        </div>
      </aside>
      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-breadcrumb">
            <span>THE GAME NEVER STOPS</span>
            <span className="header-divider" />
            <span className="desktop-date">Saturday, 26 December 2026</span>
          </div>
          <div className="topbar-actions">
            <span className="demo-pill">
              <span className="status-dot" /> DEMO MODE
            </span>
            <div className="notification-wrap">
              <button
                className="icon-button"
                aria-label="Notifications"
                aria-expanded={notifications}
                onClick={() => setNotifications(!notifications)}
              >
                <Bell size={19} />
              </button>
              {notifications && (
                <div className="notification-panel">
                  <strong>You’re all caught up</strong>
                  <p>Match alerts will be available when live updates are connected.</p>
                </div>
              )}
            </div>
            <AccountMenu />
          </div>
        </header>
        <main>{children}</main>
        <footer className="page-footer">
          <span>© 2026 Krikbuzz Live. For the fans, by the fans.</span>
          <span>
            <CircleHelp size={13} /> Stored sample matches · Simulated demo
          </span>
        </footer>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation.map((n) => (
          <Link key={n.to} to={n.to} className={path === n.to ? "active" : ""}>
            <n.icon size={19} />
            <span>
              {n.label === "Live Matches"
                ? "Matches"
                : n.label === "Leaderboard"
                  ? "Ranks"
                  : n.label}
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
export function Badge({ children, kind = "green" }: { children: ReactNode; kind?: string }) {
  return <span className={`badge ${kind}`}>{children}</span>;
}
export function Panel({
  title,
  icon,
  children,
  action,
  className = "",
}: {
  title?: string;
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      {title && (
        <div className="panel-title">
          <h2>
            {icon}
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function PageHeading({
  eyebrow = "YOUR CRICKET. YOUR WAY.",
  title,
  text,
}: {
  eyebrow?: string;
  title: string;
  text: string;
}) {
  return (
    <div className="page-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
export function TeamFlag({ team, small = false }: { team: string; small?: boolean }) {
  return (
    <span
      className={`team-flag ${small ? "small" : ""} flag-${team.toLowerCase()}`}
      role="img"
      aria-label={`${team} flag`}
    >
      {team === "AUS"
        ? "✦"
        : team === "ENG"
          ? "✚"
          : team === "SA"
            ? "❯"
            : team === "NZ"
              ? "✦"
              : null}
    </span>
  );
}
export function Ball({ value }: { value: string }) {
  return (
    <span
      className={`ball ${value === "4" || value === "6" ? "boundary" : value === "W" ? "wicket" : ""}`}
    >
      {value}
    </span>
  );
}
export function MatchCard({ compact = false, data }: { compact?: boolean; data: MatchData }) {
  const { match, scorecard, scorecards } = data;
  return (
    <Panel className={`match-card ${compact ? "compact" : ""}`}>
      <div className="match-meta">
        <span>
          <span className="status-dot" /> STORED MATCH
        </span>
        <span>{match.name}</span>
        <Badge kind="neutral">T20</Badge>
      </div>
      {[match.team1, match.team2].map((team, i) => {
        const score = scorecards.find((s) => s.batting_team === team);
        const started = score && score.innings <= match.current_innings;
        return (
          <div className={`score-row ${i ? "second" : ""}`} key={team}>
            <div className="team-name">
              <TeamFlag team={team === "India" ? "IND" : team === "Australia" ? "AUS" : team} />
              <div>
                <strong>{team}</strong>
                <span>
                  {match.status === "completed"
                    ? "Innings complete"
                    : match.batting_team === team
                      ? "Batting"
                      : started
                        ? "Innings complete"
                        : "Yet to bat"}
                </span>
              </div>
            </div>
            <div className="score">
              {started ? (
                <>
                  <strong>
                    {score.total_runs}
                    <span>/{score.wickets}</span>
                  </strong>
                  <span>({score.overs} overs)</span>
                </>
              ) : (
                <strong className="dash-score">—</strong>
              )}
            </div>
          </div>
        );
      })}
      <div className="match-insight">
        <span>
          {match.status === "completed"
            ? "Match completed"
            : `Innings ${match.current_innings} · ${match.batting_team} batting`}
        </span>
        <span>
          CRR <strong>{Number(scorecard?.run_rate ?? 0).toFixed(2)}</strong>
        </span>
      </div>
      <div className="current-over">
        <span>Score from stored deliveries</span>
      </div>
      <Link to="/match/$matchId" params={{ matchId: match.id }} className="match-link">
        View Match Centre <ArrowRight size={17} />
      </Link>
    </Panel>
  );
}
export const fixtures = [
  {
    a: "ENG",
    b: "SA",
    name: "England vs South Africa",
    series: "ICC Men’s T20 World Cup",
    date: "Tomorrow",
    time: "7:30 PM IST",
    venue: "Kensington Oval, Barbados",
  },
  {
    a: "NZ",
    b: "PAK",
    name: "New Zealand vs Pakistan",
    series: "ICC Men’s T20 World Cup",
    date: "28 Dec",
    time: "8:00 PM IST",
    venue: "Providence Stadium, Guyana",
  },
];
export function Fixtures() {
  return (
    <div className="fixture-grid">
      {fixtures.map((f) => (
        <Panel key={f.name} className="fixture-card">
          <div className="fixture-meta">
            <span>{f.series}</span>
            <Badge kind="neutral">T20</Badge>
          </div>
          <div className="fixture-teams">
            <TeamFlag team={f.a} small />
            <strong>{f.a}</strong>
            <span>vs</span>
            <TeamFlag team={f.b} small />
            <strong>{f.b}</strong>
          </div>
          <div className="fixture-time">
            <strong>{f.date}</strong>
            <span>·</span>
            <span>{f.time}</span>
          </div>
          <p>{f.venue}</p>
          <span className="sample-label">Sample fixture</span>
        </Panel>
      ))}
    </div>
  );
}
export function Avatar({ initials, color = "green" }: { initials: string; color?: string }) {
  return <span className={`avatar ${color}`}>{initials}</span>;
}
export function LeaderPreview() {
  const { user } = useAuth();
  const board = useQuery(leaderboardOptions(null, user?.id));
  const top = (board.data ?? []).slice(0, 3);
  return (
    <Panel
      title="Top of the game"
      icon={<Trophy size={17} className="text-warning" />}
      action={<Badge kind="neutral">RANKINGS</Badge>}
    >
      <div className="mini-leaders">
        {top.map((l, i) => (
          <div className="mini-leader" key={`${l.place}-${l.display_name}-${i}`}>
            <span className={`rank rank-${i}`}>{l.place}</span>
            <Avatar initials={initialsOf(l.display_name)} color={["green", "violet", "orange"][i] ?? "green"} />
            <div>
              <strong>{l.display_name}</strong>
              <span>{l.correct} correct predictions</span>
            </div>
            <strong className="leader-points">
              {l.points.toLocaleString()}
              <small>pts</small>
            </strong>
          </div>
        ))}
        {!top.length && (
          <p className="content-pad">
            {board.isPending ? "Loading rankings…" : "No scored predictions yet."}
          </p>
        )}
      </div>
      <Link to="/leaderboard" className="subtle-link">
        View full leaderboard <ArrowRight size={15} />
      </Link>
    </Panel>
  );
}
export function PredictionPromo() {
  return (
    <Panel className="prediction-promo">
      <div className="promo-top">
        <div className="icon-tile">
          <Target size={23} />
        </div>
        <Badge>10 PTS PER CALL</Badge>
      </div>
      <h2>
        Think you know
        <br />
        what’s coming?
      </h2>
      <p>
        Predict the next over. Get it right.
        <br />
        Make your way to the top.
      </p>
      <div className="preview-buckets">
        <span>0–5</span>
        <span>6–10</span>
        <span>11+</span>
      </div>
      <Link className="button primary full" to="/predictions">
        Make your prediction <ArrowRight size={16} />
      </Link>
      <small>Free to play. All about the game.</small>
    </Panel>
  );
}
export function HomePage({ matchIds }: { matchIds: string[] }) {
  return (
    <div className="page-content home-content">
      <div className="welcome-line">
        <div>
          <h1>
            Welcome to your cricket home<span className="text-primary">.</span>
          </h1>
          <p>Every ball. Every call. Every moment.</p>
        </div>
        <span className="small-demo">
          <span className="status-dot" /> You’re exploring the demo
        </span>
      </div>
      <div
        className="hero"
        style={{
          backgroundImage: `linear-gradient(90deg, var(--hero-shade) 0%, var(--hero-shade-soft) 51%, transparent 100%), url(${stadium.url})`,
        }}
      >
        <div className="hero-content">
          <Badge>
            <Zap size={12} /> THE ULTIMATE MATCHDAY EXPERIENCE
          </Badge>
          <h2>
            Don’t just watch.
            <br />
            <span>Be in the game.</span>
          </h2>
          <p>
            Follow the action, back your instincts, and share
            <br className="desktop-break" /> the moment with a world of cricket fans.
          </p>
          <Link to="/match/$matchId" params={{ matchId: "demo" }} className="button primary">
            Explore Match Centre <ArrowRight size={16} />
          </Link>
          <span className="hero-note">A sample match. A real matchday experience.</span>
        </div>
        <span className="hero-corner">CRICKET. CONNECTED.</span>
      </div>
      <div className="home-columns">
        <div className="home-main">
          <div className="section-heading">
            <h2>
              <Radio size={19} className="text-primary" /> In the spotlight{" "}
              <Badge kind="neutral">{matchIds.length} MATCHES</Badge>
            </h2>
            <Link to="/live-matches">
              All matches <ChevronRight size={15} />
            </Link>
          </div>
          {matchIds.length ? (
            matchIds.map((id) => <StoredMatchCard key={id} id={id} />)
          ) : (
            <Panel>
              <p className="content-pad">No stored matches yet.</p>
            </Panel>
          )}
          <div className="section-heading fixtures-heading">
            <h2>Coming up next</h2>
            <span>Sample schedule</span>
          </div>
          <Fixtures />
          <div className="section-heading">
            <h2>
              <Flame size={18} className="text-warning" /> Popular match-ups
            </h2>
          </div>
          <Link to="/match/$matchId" params={{ matchId: "demo" }} className="popular-match">
            <div className="popular-flags">
              <TeamFlag team="IND" small />
              <TeamFlag team="AUS" small />
            </div>
            <div>
              <strong>India vs Australia</strong>
              <span>The rivalry. The stage. The big moments.</span>
            </div>
            <Badge kind="neutral">SUPER 8</Badge>
            <ChevronRight size={18} />
          </Link>
        </div>
        <aside className="home-rail">
          <PredictionPromo />
          <LeaderPreview />
          <Panel className="ai-promo">
            <Sparkles size={23} />
            <h2>A little more insight.</h2>
            <p>Ask your match assistant about the stats behind the action.</p>
            <Link to="/ask-ai">
              Meet the Match AI <ArrowRight size={15} />
            </Link>
            <span className="sample-label">Answers use stored match statistics</span>
          </Panel>
        </aside>
      </div>
      <div className="features-strip">
        {[
          {
            icon: Activity,
            title: "Every ball, in focus",
            text: "Scores, stats & ball-by-ball action",
            to: "/live-matches",
          },
          {
            icon: Target,
            title: "Trust your cricket instinct",
            text: "Over predictions & friendly competition",
            to: "/predictions",
          },
          {
            icon: MessageCircle,
            title: "A seat with the fans",
            text: "Matchday conversations that connect",
            to: "/fan-zone",
          },
        ].map((f) => (
          <Link key={f.title} to={f.to}>
            <div className="feature-icon">
              <f.icon size={23} />
            </div>
            <div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
            <ChevronRight size={17} />
          </Link>
        ))}
      </div>
    </div>
  );
}
export function ConnectionNotice({ children }: { children: ReactNode }) {
  return (
    <div className="connection-notice">
      <CircleHelp size={17} />
      <span>{children}</span>
    </div>
  );
}
export function metadata(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | Krikbuzz Live` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | Krikbuzz Live` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
