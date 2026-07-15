import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PriceChart } from "@/components/market/price-chart";
import { nationMarkets } from "@/lib/market/data";
import "./replay.css";
export const dynamic = "force-dynamic";
export default async function ReplayPage({
  searchParams,
}: {
  searchParams: Promise<{ market?: string }>;
}) {
  const { market = "ENG" } = await searchParams,
    code = market.toUpperCase();
  const s = await createClient(),
    { data } = await s
      .from("market_snapshots")
      .select("price,calculated_at")
      .eq("nation_code", code)
      .order("calculated_at", { ascending: true })
      .limit(500);
  const points = (data ?? []).map((r) => ({
    time: r.calculated_at,
    price: Number(r.price),
    source: "live" as const,
  }));
  return (
    <main className="replay-page">
      <nav>
        <Link href="/">← Markets</Link>
      </nav>
      <header>
        <small>MARKET REPLAY</small>
        <h1>Time machine</h1>
        <p>
          Reconstruct persisted, provider-driven market prices. Every point here
          was stored at ingestion time.
        </p>
        <div>
          {nationMarkets.map(({ code: c }) => (
            <Link
              className={c == code ? "active" : ""}
              href={`/replay?market=${c}`}
              key={c}
            >
              {c}
            </Link>
          ))}
        </div>
      </header>
      <section>
        {points.length > 1 ? (
          <PriceChart data={points} />
        ) : (
          <div className="replay-empty">
            <b>{points.length} persisted point</b>
            <p>
              Replay becomes available after at least two ingestion cycles for{" "}
              {code}.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
