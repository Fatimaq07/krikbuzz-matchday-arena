import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Panel, PageHeading } from "./cricket";
export function AuthPreview({ signup = false }: { signup?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState("");
  return (
    <div className="page-content">
      <div className="auth-container">
        <div className="auth-icon">
          <LockKeyhole size={23} />
        </div>
        <PageHeading
          title={signup ? "Your next innings starts here." : "Welcome back, cricket fan."}
          text={
            signup ? "A home for your cricket instincts." : "The game is better with you in it."
          }
          eyebrow={signup ? "JOIN KRIKBUZZ LIVE" : "LOG IN TO KRIKBUZZ LIVE"}
        />
        <Panel>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setStatus(
                "Account services are not connected in this frontend preview. Your details have not been sent or stored.",
              );
            }}
          >
            {signup && (
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input
                  id="name"
                  required
                  placeholder="Enter your name"
                  autoComplete="name"
                  maxLength={80}
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                required
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="password-input">
                <input
                  id="password"
                  type={visible ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder={signup ? "Create a password (8+ characters)" : "Enter your password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button className="button primary full" type="submit">
              {signup ? "Preview sign up" : "Preview log in"}
              <ArrowRight size={16} />
            </button>
            {status && (
              <p className="form-status" role="status">
                {status}
              </p>
            )}
          </form>
          <p className="auth-switch">
            {signup ? "Already part of the crowd?" : "New to Krikbuzz Live?"}
            <Link to={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Sign up"}</Link>
          </p>
        </Panel>
        <p className="auth-disclaimer">
          Interface preview only. No account will be created and no sign-in session is available.
          Please do not enter a real password.
        </p>
      </div>
    </div>
  );
}
