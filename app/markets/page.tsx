import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { nationMarkets } from "@/lib/market/data";
import "./markets.css";

export const dynamic = "force-dynamic";

export default async function MarketsPage() {
  const fallback = new Map(
    nationMarkets.map((market) => [market.code, market]),
  );
  const admin = createAdminClient();
  const [{ data: nations }, { data: snapshots }] = await Promise.all([
    admin
      .from("nations")
      .select("code,name,flag,base_price")
      .eq("active", true)
      .order("name"),
    admin
      .from("market_snapshots")
      .select("nation_code,price,change_percent,calculated_at")
      .order("calculated_at", { ascending: false })
      .limit(2000),
  ]);
  const latest = new Map<
    string,
    { price: number; change: number; calculatedAt: string }
  >();
  for (const row of snapshots ?? [])
    if (!latest.has(row.nation_code))
      latest.set(row.nation_code, {
        price: Number(row.price),
        change: Number(row.change_percent),
        calculatedAt: row.calculated_at,
      });
  const rows = (
    nations?.length
      ? nations
      : [...fallback.values()].map((m) => ({
          code: m.code,
          name: m.name,
          flag: m.flag,
          base_price: m.basePrice,
        }))
  ).map((nation) => {
    const live = latest.get(nation.code);
    return {
      ...nation,
      price: live?.price ?? null,
      change: live?.change ?? null,
      source: live
        ? Date.now() - new Date(live.calculatedAt).getTime() <= 10 * 60_000
          ? "LIVE TXLINE"
          : "LAST VERIFIED"
        : "AWAITING TXLINE",
    };
  });
  return (
    <main className="markets-directory">
      <nav>
        <Link href="/">WCC / OVERVIEW</Link>
        <span>FIFA WORLD CUP 2026</span>
      </nav>
      <header>
        <small>GLOBAL EXCHANGE</small>
        <h1>All nation markets</h1>
        <p>{rows.length} of 48 tournament teams available</p>
      </header>
      <section>
        {rows.map((row) => (
          <Link
            href={`/markets/${row.code.toLowerCase()}`}
            className="market-row"
            key={row.code}
          >
            <span className="team-flag">{row.flag}</span>
            <span className="team-name">
              <b>{row.name}</b>
              <small>{row.code}</small>
            </span>
            <span className="source">{row.source}</span>
            <span className="market-price">
              <b>{row.price === null ? "—" : `$${row.price.toFixed(2)}`}</b>
              <small
                className={
                  row.change !== null && row.change >= 0 ? "pos" : "neg"
                }
              >
                {row.change === null
                  ? "Provider data pending"
                  : `${row.change >= 0 ? "+" : ""}${row.change.toFixed(2)}%`}
              </small>
            </span>
          </Link>
        ))}
      </section>
    </main>
  );
}
