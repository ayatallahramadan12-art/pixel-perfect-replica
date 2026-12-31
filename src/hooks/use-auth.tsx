import type { Session, User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import { myProfileQuery } from "@/lib/queries";
import type { Profile } from "@/lib/types";

type AuthValue = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  /** True until the browser has checked for a saved session. */
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const lastUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    void supabase.auth.getSession().then(({ data: current }) => {
      setSession(current.session);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (loading) return;
    if (lastUserId.current !== undefined && lastUserId.current !== userId) {
      // A different person (or nobody) is signed in: drop private data.
      queryClient.removeQueries({ queryKey: ["mine"] });
      queryClient.removeQueries({ queryKey: ["avatar"] });
    }
    lastUserId.current = userId;
  }, [userId, loading, queryClient]);

  const profileResult = useQuery({ ...myProfileQuery(userId ?? ""), enabled: userId !== null });

  const value = useMemo<AuthValue>(
    () => ({
      user: session?.user ?? null,
      session,
      profile: userId ? (profileResult.data ?? null) : null,
      loading,
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, userId, profileResult.data, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
