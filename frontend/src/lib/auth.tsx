// Auth provider — persists JWT in secure storage. Guest users get a null user;
// pages must work for both authenticated + guest sessions.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storage } from "@/src/utils/storage";
import { api, PublicUser } from "@/src/lib/api";

type AuthCtx = {
  user: PublicUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (email: string, password: string, name: string, language: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);
const TOKEN_KEY = "daras.token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await storage.secureGet<string>(TOKEN_KEY, "");
      if (token) {
        const r = await api.me();
        if (r.ok) setUser(r.data.user);
        else await storage.secureRemove(TOKEN_KEY);
      }
      setLoading(false);
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const r = await api.login({ email, password });
    if (!r.ok) return { ok: false, error: r.error };
    await storage.secureSet(TOKEN_KEY, r.data.token);
    setUser(r.data.user);
    return { ok: true };
  }, []);

  const signUp = useCallback(async (email: string, password: string, name: string, language: string) => {
    const r = await api.register({ email, password, name, language });
    if (!r.ok) return { ok: false, error: r.error };
    await storage.secureSet(TOKEN_KEY, r.data.token);
    setUser(r.data.user);
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    await storage.secureRemove(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut }), [user, loading, signIn, signUp, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
