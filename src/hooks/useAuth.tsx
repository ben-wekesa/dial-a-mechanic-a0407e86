/**
 * Auth state for the whole app.
 *
 * `loading` stays true until the session is known AND, for a signed-in user,
 * their profile and roles have been fetched. Guards and the Login redirect
 * rely on that, so they never act on a half-loaded user.
 *
 * Role checks always look at ALL roles (a user can be admin and mechanic):
 *   isAdmin    = hasRole("admin")
 *   isMechanic = hasRole("mechanic")
 *   isClient   = neither admin nor mechanic
 *   home       = getRoleHome(roles)
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { site } from "@/config/site";
import { getRoleHome, isClientRoles, type AppRole } from "@/lib/roles";
import { clearRequestDraft } from "@/components/services/requestForm";

export { getRoleHome } from "@/lib/roles";
export type { AppRole } from "@/lib/roles";

interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  /** Primary role from get_user_role (kept for older code; prefer hasRole). */
  role: AppRole | null;
  roles: AppRole[];
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refetchProfile: () => Promise<void>;
  refetchRoles: () => Promise<void>;
  isAdmin: boolean;
  isMechanic: boolean;
  isClient: boolean;
  hasRole: (role: AppRole) => boolean;
  /** Home path for the signed-in user's roles ("/admin", "/mechanic" or "/orders"). */
  home: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [sessionReady, setSessionReady] = useState(false);
  /** User id whose profile + roles are loaded into state. */
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  /** User id currently being loaded; guards against stale responses. */
  const loadingFor = useRef<string | null>(null);
  const { toast } = useToast();

  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
    if (loadingFor.current !== userId) return;
    if (!error && data) setProfile(data);
  }, []);

  const fetchRoles = useCallback(async (userId: string) => {
    const [primary, all] = await Promise.all([
      supabase.rpc("get_user_role", { _user_id: userId }),
      supabase.rpc("get_user_roles", { _user_id: userId }),
    ]);
    if (loadingFor.current !== userId) return;
    setRole(!primary.error && primary.data ? (primary.data as AppRole) : "client");
    setRoles(!all.error && all.data ? (all.data as AppRole[]) : ["client"]);
  }, []);

  const loadUser = useCallback(
    async (userId: string) => {
      loadingFor.current = userId;
      await Promise.all([fetchProfile(userId), fetchRoles(userId)]);
      if (loadingFor.current === userId) setLoadedFor(userId);
    },
    [fetchProfile, fetchRoles],
  );

  const applySession = useCallback(
    (next: Session | null) => {
      setSession(next);
      setUser(next?.user ?? null);
      setSessionReady(true);
      const nextId = next?.user?.id ?? null;
      if (nextId) {
        // Token refreshes fire for the same user; only load once per user.
        if (loadingFor.current !== nextId) {
          // Defer: never await Supabase calls inside onAuthStateChange.
          setTimeout(() => loadUser(nextId), 0);
          loadingFor.current = nextId;
        }
      } else {
        loadingFor.current = null;
        setLoadedFor(null);
        setProfile(null);
        setRole(null);
        setRoles([]);
      }
    },
    [loadUser],
  );

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => applySession(next));
    supabase.auth.getSession().then(({ data: { session: initial } }) => applySession(initial));
    return () => subscription.unsubscribe();
  }, [applySession]);

  const signUp = async (email: string, password: string, fullName: string, phone?: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone,
        },
      },
    });

    if (error) throw error;

    toast({
      title: "Account created",
      description: `Welcome to ${site.name}.`,
    });
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    toast({
      title: "Welcome back",
      description: "You are signed in.",
    });
  };

  const signOut = async () => {
    // Don't leave a half-filled booking (name, phone, address) for the next person on this device.
    clearRequestDraft();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    toast({
      title: "Signed out",
      description: "You have been signed out.",
    });
  };

  const refetchProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  const refetchRoles = async () => {
    if (user) await fetchRoles(user.id);
  };

  const hasRole = useCallback((checkRole: AppRole) => roles.includes(checkRole), [roles]);

  const loading = !sessionReady || (!!user && loadedFor !== user.id);

  const value: AuthContextType = {
    user,
    session,
    profile,
    role,
    roles,
    loading,
    signUp,
    signIn,
    signOut,
    refetchProfile,
    refetchRoles,
    isAdmin: hasRole("admin"),
    isMechanic: hasRole("mechanic"),
    isClient: !!user && isClientRoles(roles),
    hasRole,
    home: getRoleHome(roles),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
