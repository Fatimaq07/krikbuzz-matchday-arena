import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
const AuthContext = createContext<{
  user: User | null;
  loading: boolean;
  name: string;
  isAdmin: boolean;
  logout: () => Promise<void>;
}>({ user: null, loading: true, name: "", isAdmin: false, logout: async () => {} });
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  useEffect(() => {
    let alive = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED"
      ) {
        setUser(session?.user ?? null);
        setLoading(false);
      }
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        // Keep asynchronous work outside the authentication callback lock.
        queueMicrotask(() => {
          void router.invalidate();
          if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
        });
      }
    });
    void supabase.auth
      .getUser()
      .then(({ data }) => {
        if (alive) {
          setUser(data.user);
          setLoading(false);
        }
      })
      .catch(() => {
        if (alive) {
          setUser(null);
          setLoading(false);
        }
      });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, [router, queryClient]);
  const profile = useQuery({
    queryKey: ["identity", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ data, error }, { data: admin, error: roleError }] = await Promise.all([
        supabase.from("profiles").select("name").eq("id", user!.id).single(),
        supabase.rpc("has_role", { _user_id: user!.id, _role: "admin" }),
      ]);
      if (error || roleError) throw new Error("Unable to load your profile.");
      return { name: data.name, isAdmin: admin };
    },
  });
  async function logout() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    await navigate({ to: "/login", replace: true });
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        name: profile.data?.name ?? "",
        isAdmin: profile.data?.isAdmin ?? false,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  return useContext(AuthContext);
}
