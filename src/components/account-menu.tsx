import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { LogIn, ArrowRight, ChevronDown, UserRound, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
export function AccountMenu() {
  const { user, loading, name, isAdmin, logout } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  if (loading)
    return (
      <span className="text-muted-foreground" role="status">
        Checking session…
      </span>
    );
  if (!user)
    return (
      <>
        <Link className="login-link" to="/login">
          <LogIn size={16} /> Log in
        </Link>
        <Link className="button primary signup-top" to="/signup">
          Sign up <ArrowRight size={14} />
        </Link>
      </>
    );
  return (
    <div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="button" aria-label="Profile menu">
            <UserRound size={15} />
            <span className="max-w-24 truncate">{name || "My profile"}</span>
            <ChevronDown size={13} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>
            <span className="block truncate">{name || "Cricket fan"}</span>
            <span className="block truncate text-xs font-normal text-muted-foreground mt-1">
              {user.email}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/account">Your profile</Link>
          </DropdownMenuItem>
          {isAdmin && (
            <DropdownMenuItem asChild>
              <Link to="/admin">Admin preview</Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            disabled={pending}
            onSelect={() => {
              setPending(true);
              setError("");
              void logout()
                .catch(() => setError("Unable to log out. Please try again."))
                .finally(() => setPending(false));
            }}
          >
            <LogOut size={15} />
            {pending ? "Logging out…" : "Log out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <span role="alert" className="text-destructive text-xs">
          {error}
        </span>
      )}
    </div>
  );
}
