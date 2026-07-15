import { NextRequest, NextResponse } from "next/server";
import { nationMarkets } from "@/lib/market/data";
import { createAdminClient } from "@/lib/supabase/admin";
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 50);
  const { data: snapshots } = await createAdminClient()
    .from("market_snapshots")
    .select("nation_code,price,change_percent,calculated_at")
    .order("calculated_at", { ascending: false })
    .limit(1000);
  const latest = new Map<string, { price: number; changePercent: number }>();
  for (const row of snapshots ?? []) {
    if (!latest.has(row.nation_code))
      latest.set(row.nation_code, {
        price: Number(row.price),
        changePercent: Number(row.change_percent),
      });
  }
  const data = nationMarkets
    .filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q),
    )
    .slice(0, 8)
    .map(({ code, name, flag }) => ({
      code,
      name,
      flag,
      price: latest.get(code)?.price ?? null,
      changePercent: latest.get(code)?.changePercent ?? null,
      source: latest.has(code) ? "txline" : "awaiting-txline",
    }));
  return NextResponse.json({ data });
}
