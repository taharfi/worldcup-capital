import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const admin = createAdminClient();
    const [
      { data: nations, error: ne },
      { data: snapshots, error: se },
      { data: transactions },
    ] = await Promise.all([
      admin
        .from("nations")
        .select("code,name,flag,base_price,circulating_shares")
        .eq("active", true),
      admin
        .from("market_snapshots")
        .select(
          "nation_code,price,previous_price,change_percent,market_cap,volume,volatility,confidence,inputs,components,calculated_at",
        )
        .order("calculated_at", { ascending: false })
        .limit(1000),
      admin
        .from("transactions")
        .select("total,executed_at")
        .gte("executed_at", new Date(Date.now() - 86400000).toISOString()),
    ]);
    if (ne || se) throw ne || se;
    const latest = new Map<string, (typeof snapshots)[number]>(),
      historyMap = new Map<string, { t: string; v: number }[]>();
    for (const s of snapshots ?? []) {
      if (!latest.has(s.nation_code)) latest.set(s.nation_code, s);
      const bucket = new Date(s.calculated_at).toISOString().slice(0, 16),
        arr = historyMap.get(bucket) ?? [];
      arr.push({ t: s.calculated_at, v: Number(s.price) });
      historyMap.set(bucket, arr);
    }
    const markets = (nations ?? []).flatMap((n) => {
      const s = latest.get(n.code);
      if (!s) return [];
      const price = Number(s.price),
        previous = Number(s.previous_price);
      const status =
        Date.now() - new Date(s.calculated_at).getTime() <= 10 * 60_000
          ? "live"
          : "last_verified";
      return {
        code: n.code,
        name: n.name,
        flag: n.flag,
        price,
        previousPrice: previous,
        change: Number(
          s.change_percent ?? ((price - previous) / previous) * 100,
        ),
        changePercent: Number(s.change_percent),
        marketCap: Number(s.market_cap),
        volume: Number(s.volume),
        volatility: Number(s.volatility),
        confidence: Number(s.confidence),
        calculatedAt: s.calculated_at,
        source: "txline",
        status,
      };
    });
    const indexHistory = [...historyMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([t, values]) => ({
        t,
        v: values.reduce((sum, x) => sum + x.v, 0) / values.length,
      }))
      .slice(-96);
    const marketCap = markets.reduce((sum, m) => sum + m.marketCap, 0),
      volume24h = (transactions ?? []).reduce(
        (sum, t) => sum + Number(t.total),
        0,
      ),
      confidence =
        markets.reduce((sum, m) => sum + m.confidence, 0) /
        Math.max(markets.length, 1);
    return NextResponse.json(
      {
        data: markets,
        history: indexHistory,
        stats: {
          marketCap,
          volume24h,
          confidence,
          tradeCount: transactions?.length ?? 0,
        },
        meta: {
          count: markets.length,
          unavailableCount: (nations?.length ?? 0) - markets.length,
          liveCount: markets.filter((market) => market.status === "live")
            .length,
          source: "supabase-live",
          calculatedAt: new Date().toISOString(),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      {
        data: [],
        history: [],
        stats: null,
        meta: {
          source: "provider-unavailable",
          error: error instanceof Error ? error.message : "unavailable",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
