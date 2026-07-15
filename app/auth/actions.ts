"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";

export async function signInWithGoogle() {
  if (!hasSupabaseConfig()) redirect("/auth?error=Supabase+is+not+configured");
  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${origin}/auth/callback` } });
  if (error) redirect(`/auth?error=${encodeURIComponent(error.message)}`);
  if (data.url) redirect(data.url);
}

export async function continueAsGuest() {
  if (!hasSupabaseConfig()) redirect("/auth?error=Supabase+is+not+configured");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInAnonymously();
  if (error) redirect(`/auth?error=${encodeURIComponent(error.message)}`);
  redirect("/portfolio");
}

export async function signOut() {
  if (hasSupabaseConfig()) { const supabase = await createClient(); await supabase.auth.signOut(); }
  redirect("/");
}
