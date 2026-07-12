"use client";

import { createClient } from "@/lib/supabase/browser";
import { siteUrl } from "@/lib/env";
import { LogIn, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";

export function AuthButton() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setMounted(true);

    const supabase = createClient();
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function login() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${siteUrl}/auth/callback`
      }
    });
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  if (!mounted || loading) {
    return <div className="h-10 w-28 animate-pulse rounded-2xl bg-slate-200" />;
  }

  if (!user) {
    return (
      <button onClick={login} className="btn-primary">
        <LogIn size={18} /> Entrar com Google
      </button>
    );
  }

  return (
    <button onClick={logout} className="btn-secondary">
      <LogOut size={18} /> Sair
    </button>
  );
}
