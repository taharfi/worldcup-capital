import Link from "next/link";
import { continueAsGuest, signInWithGoogle } from "./actions";
import "./auth.css";

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main className="auth-shell"><Link href="/" className="auth-brand">WCC / WORLD CUP CAPITAL</Link><section className="auth-panel"><span className="auth-kicker">MARKET ACCESS</span><h1>Enter the global<br/>football exchange.</h1><p>Your portfolio follows every probability shift, match event, and tournament outcome.</p>{error&&<div className="auth-error" role="alert">{error}</div>}<form action={signInWithGoogle}><button className="auth-google">Continue with Google</button></form><div className="auth-or"><span/>OR<span/></div><form action={continueAsGuest}><button className="auth-guest">Explore as guest</button></form><small>Guest portfolios are temporary and tied to this browser. By continuing, you agree to the market rules and privacy policy.</small></section></main>;
}
