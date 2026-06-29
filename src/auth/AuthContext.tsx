import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { resolveAppConfig } from "../config/appConfig";

export type AuthStatus = "demo" | "loading" | "authenticated" | "unauthenticated" | "misconfigured";

interface AuthContextValue {
  status: AuthStatus;
  session: Session | null;
  userEmail?: string;
  error: string;
  signInWithPassword(email: string, password: string): Promise<void>;
  sendMagicLink(email: string): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function createBrowserClient(): SupabaseClient | null {
  const config = resolveAppConfig();
  if (config.mode === "demo" || !config.supabaseUrl || !config.supabaseAnonKey) return null;
  return createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export function AuthProvider({ children }: PropsWithChildren) {
  const config = useMemo(() => resolveAppConfig(), []);
  const client = useMemo(() => createBrowserClient(), []);
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthStatus>(config.mode === "demo" ? "demo" : "loading");
  const [error, setError] = useState("");

  useEffect(() => {
    if (config.mode === "demo") return;
    if (!client) {
      setStatus("misconfigured");
      setError("Supabase er ikke konfigurert.");
      return;
    }

    let active = true;
    client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError("Innloggingsstatus kunne ikke leses.");
        setStatus("unauthenticated");
        return;
      }
      setSession(data.session);
      setStatus(data.session ? "authenticated" : "unauthenticated");
    });
    const { data: subscription } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setStatus(nextSession ? "authenticated" : "unauthenticated");
      setError("");
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [client, config.mode]);

  const value = useMemo<AuthContextValue>(() => ({
    status,
    session,
    userEmail: session?.user.email,
    error,
    async signInWithPassword(email, password) {
      if (!client) throw new Error("Supabase er ikke konfigurert.");
      const { error: signInError } = await client.auth.signInWithPassword({ email, password });
      if (signInError) throw new Error("Innloggingen mislyktes. Kontroller e-post og passord.");
    },
    async sendMagicLink(email) {
      if (!client) throw new Error("Supabase er ikke konfigurert.");
      const { error: otpError } = await client.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: window.location.origin },
      });
      if (otpError) throw new Error("Innloggingslenken kunne ikke sendes.");
    },
    async signOut() {
      if (client) await client.auth.signOut();
    },
  }), [client, error, session, status]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth må brukes innenfor AuthProvider.");
  return value;
}
