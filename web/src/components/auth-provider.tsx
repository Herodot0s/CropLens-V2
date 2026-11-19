"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export interface AuthProfile {
  id: string;
  email: string;
  fullName?: string | null;
  role: "urban_farmer" | "admin";
  status?: string;
  createdAt?: string | null;
}

export interface AuthProfileContextValue {
  session: Session | null;
  accessToken: string | null;
  profile: AuthProfile | null;
  loading: boolean;
  isSuspended: boolean;
  refreshProfile: () => Promise<AuthProfile | null>;
  signOut: () => Promise<void>;
}

type ProfileFetchOutcome =
  | { status: "ok"; profile: AuthProfile }
  | { status: "fallback"; profile: AuthProfile }
  | { status: "suspended" };

const AuthProfileContext = createContext<AuthProfileContextValue | null>(null);

function buildFallbackProfile(session: Session): AuthProfile {
  // Never trust client-mutable user_metadata.role on fallback (ADR-0028)
  return {
    id: session.user.id,
    email: session.user.email || "",
    fullName: session.user.user_metadata?.full_name || undefined,
    role: "urban_farmer",
    status: "active",
    createdAt: session.user.created_at ?? null,
  };
}

function normalizeServerProfile(raw: any, session: Session): AuthProfile {
  return {
    id: raw.id || session.user.id,
    email: raw.email || session.user.email || "",
    fullName: raw.fullName ?? undefined,
    role: raw.role === "admin" ? "admin" : "urban_farmer",
    status: raw.status || "active",
    createdAt: raw.createdAt ?? session.user?.created_at ?? null,
  };
}

/**
 * Shared authentication and profile context that resolves `supabase.auth.getSession()`
 * and deduplicates `GET /api/auth/profile` calls across Navbar, AdminShell, and pages.
 */
export function AuthProfileProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSuspended, setIsSuspended] = useState<boolean>(false);

  const mountedRef = useRef<boolean>(true);
  const latestTokenRef = useRef<string | null>(null);
  const resolvedTokenRef = useRef<string | null>(null);
  const lastOutcomeRef = useRef<ProfileFetchOutcome | null>(null);
  const inFlightRef = useRef<{
    token: string;
    promise: Promise<ProfileFetchOutcome>;
  } | null>(null);
  const suspendedLockRef = useRef<boolean>(false);

  const fetchProfileForSession = useCallback(
    async (
      targetSession: Session,
      force = false
    ): Promise<ProfileFetchOutcome> => {
      const token = targetSession.access_token;

      if (
        !force &&
        resolvedTokenRef.current === token &&
        lastOutcomeRef.current
      ) {
        return lastOutcomeRef.current;
      }

      if (!force && inFlightRef.current?.token === token) {
        return inFlightRef.current.promise;
      }

      let promise: Promise<ProfileFetchOutcome> | null = null;
      promise = (async (): Promise<ProfileFetchOutcome> => {
        try {
          const res = await fetch("/api/auth/profile", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (res.status === 403) {
            const errBody = await res.json().catch(() => null);
            if (errBody?.code === "ACCOUNT_SUSPENDED") {
              return { status: "suspended" };
            }
          }

          if (res.ok) {
            const data = await res.json();
            const raw = data?.profile;
            if (raw?.status === "suspended") {
              return { status: "suspended" };
            }
            if (raw) {
              return {
                status: "ok",
                profile: normalizeServerProfile(raw, targetSession),
              };
            }
          }

          return {
            status: "fallback",
            profile: buildFallbackProfile(targetSession),
          };
        } catch (err) {
          console.error("Auth profile fetch failed:", err);
          return {
            status: "fallback",
            profile: buildFallbackProfile(targetSession),
          };
        } finally {
          if (promise && inFlightRef.current?.promise === promise) {
            inFlightRef.current = null;
          }
        }
      })();

      inFlightRef.current = { token, promise };
      return promise;
    },
    []
  );

  const resolveForSession = useCallback(
    async (
      nextSession: Session | null,
      options: { force?: boolean } = {}
    ): Promise<AuthProfile | null> => {
      const { force = false } = options;

      if (!nextSession?.user || !nextSession.access_token) {
        latestTokenRef.current = null;
        resolvedTokenRef.current = null;
        lastOutcomeRef.current = null;
        if (mountedRef.current) {
          setSession(null);
          setProfile(null);
          if (!suspendedLockRef.current) {
            setIsSuspended(false);
          }
          setLoading(false);
        }
        return null;
      }

      const token = nextSession.access_token;
      latestTokenRef.current = token;
      suspendedLockRef.current = false;

      const outcome = await fetchProfileForSession(nextSession, force);

      if (latestTokenRef.current !== token) {
        return null;
      }

      if (outcome.status === "suspended") {
        suspendedLockRef.current = true;
        latestTokenRef.current = null;
        resolvedTokenRef.current = null;
        lastOutcomeRef.current = null;

        if (mountedRef.current) {
          setIsSuspended(true);
          setSession(null);
          setProfile(null);
          setLoading(false);
        }
        await supabase.auth.signOut().catch(() => {});
        return null;
      }

      resolvedTokenRef.current = token;
      lastOutcomeRef.current = outcome;

      if (mountedRef.current) {
        setIsSuspended(false);
        setSession(nextSession);
        setProfile(outcome.profile);
        setLoading(false);
      }
      return outcome.profile;
    },
    [fetchProfileForSession]
  );

  useEffect(() => {
    mountedRef.current = true;

    async function initAuth() {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();
        await resolveForSession(initialSession ?? null);
      } catch (err) {
        console.error("Auth state load failed:", err);
        if (mountedRef.current) {
          setSession(null);
          setProfile(null);
          setLoading(false);
        }
      }
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void resolveForSession(nextSession ?? null);
    });

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [resolveForSession]);

  const refreshProfile = useCallback(async (): Promise<AuthProfile | null> => {
    try {
      const {
        data: { session: activeSession },
      } = await supabase.auth.getSession();
      return await resolveForSession(activeSession ?? null, { force: true });
    } catch (err) {
      console.error("Auth profile refresh failed:", err);
      return null;
    }
  }, [resolveForSession]);

  const signOut = useCallback(async () => {
    suspendedLockRef.current = false;
    latestTokenRef.current = null;
    resolvedTokenRef.current = null;
    lastOutcomeRef.current = null;
    inFlightRef.current = null;

    await supabase.auth.signOut();

    if (mountedRef.current) {
      setSession(null);
      setProfile(null);
      setIsSuspended(false);
      setLoading(false);
    }
  }, []);

  const accessToken = session?.access_token ?? null;

  const value = useMemo<AuthProfileContextValue>(
    () => ({
      session,
      accessToken,
      profile,
      loading,
      isSuspended,
      refreshProfile,
      signOut,
    }),
    [session, accessToken, profile, loading, isSuspended, refreshProfile, signOut]
  );

  return (
    <AuthProfileContext.Provider value={value}>
      {children}
    </AuthProfileContext.Provider>
  );
}

/**
 * Consumes the shared AuthProfileProvider context.
 */
export function useAuthProfile(): AuthProfileContextValue {
  const ctx = useContext(AuthProfileContext);
  if (!ctx) {
    throw new Error("useAuthProfile must be used within an <AuthProfileProvider>");
  }
  return ctx;
}

/**
 * Optional AuthProfileProvider consumer that returns null outside a provider
 * (useful for standalone SSR/unit renders of Navbar or AdminShell).
 */
export function useOptionalAuthProfile(): AuthProfileContextValue | null {
  return useContext(AuthProfileContext);
}
