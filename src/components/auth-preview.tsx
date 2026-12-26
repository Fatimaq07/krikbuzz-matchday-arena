import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, LoaderCircle } from "lucide-react";
import { Panel, PageHeading } from "./cricket";
import { supabase } from "@/integrations/supabase/client";
import { loginSchema, signupSchema, authErrorMessage } from "@/lib/auth-validation";
export function AuthPreview({ signup = false }: { signup?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [isError, setIsError] = useState(false);
  const navigate = useNavigate();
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
            onSubmit={async (e) => {
              e.preventDefault();
              if (pending) return;
              const form = new FormData(e.currentTarget);
              const parsed = (signup ? signupSchema : loginSchema).safeParse(
                Object.fromEntries(form),
              );
              setStatus("");
              setIsError(false);
              if (!parsed.success) {
                setIsError(true);
                setStatus(parsed.error.issues[0]?.message ?? "Please check your details.");
                return;
              }
              setPending(true);
              try {
                if (signup) {
                  const values = signupSchema.parse(parsed.data);
                  const { data, error } = await supabase.auth.signUp({
                    email: values.email,
                    password: values.password,
                    options: {
                      data: { name: values.name },
                      emailRedirectTo: window.location.origin,
                    },
                  });
                  if (error) {
                    setIsError(true);
                    setStatus(authErrorMessage(error.code));
                  } else if (data.user?.identities?.length === 0) {
                    setIsError(true);
                    setStatus(
                      "An account with this email may already exist. Try logging in or check your inbox.",
                    );
                  } else if (data.session) {
                    await navigate({ to: "/account", replace: true });
                  } else
                    setStatus(
                      "Check your email to confirm your account. You can log in after clicking the confirmation link.",
                    );
                } else {
                  const { error } = await supabase.auth.signInWithPassword(parsed.data);
                  if (error) {
                    setIsError(true);
                    setStatus(authErrorMessage(error.code));
                  } else {
                    setStatus("You’re logged in. Opening your profile…");
                    await navigate({ to: "/account", replace: true });
                  }
                }
              } catch {
                setIsError(true);
                setStatus("Unable to connect. Check your connection and try again.");
              } finally {
                setPending(false);
              }
            }}
          >
            {signup && (
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input
                  id="name"
                  name="name"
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
                name="email"
                maxLength={255}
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
                  name="password"
                  maxLength={128}
                  type={visible ? "text" : "password"}
                  required
                  minLength={signup ? 8 : 1}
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
            <button className="button primary full" type="submit" disabled={pending}>
              {pending ? "Please wait…" : signup ? "Sign up" : "Log in"}
              {pending ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <ArrowRight size={16} />
              )}
            </button>
            {status && (
              <p className="form-status" role={isError ? "alert" : "status"}>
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
          Your profile is private. New accounts start as fans. Please confirm your email to finish
          signing up.
        </p>
      </div>
    </div>
  );
}
