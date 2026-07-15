import { NextRequest, NextResponse } from "next/server";
import { findMarket } from "@/lib/market/data";
import { calculateMarket, simulateMarket } from "@/lib/market/engine";
import type { MarketInputs } from "@/lib/market/types";
import { createAdminClient } from "@/lib/supabase/admin";

type Context = { params: Promise<{ code: string }> };
export async function GET(_request: NextRequest, { params }: Context) {
  const { code } = await params;
  const market = findMarket(code);
  if (!market)
    return NextResponse.json(
      {
        error: {
          code: "MARKET_NOT_FOUND",
          message: "Nation market not found.",
        },
      },
      { status: 404 },
    );
  const { data } = await createAdminClient()
    .from("market_snapshots")
    .select(
      "price,previous_price,change_percent,market_cap,volume,volatility,confidence,calculated_at",
    )
    .eq("nation_code", market.code)
    .order("calculated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data)
    return NextResponse.json(
      {
        error: {
          code: "TXLINE_DATA_PENDING",
          message: "No verified TxLINE quote is available for this market.",
        },
      },
      { status: 503 },
    );
  return NextResponse.json(
    {
      data: {
        code: market.code,
        name: market.name,
        flag: market.flag,
        price: Number(data.price),
        previousPrice: Number(data.previous_price),
        changePercent: Number(data.change_percent),
        marketCap: Number(data.market_cap),
        volume: Number(data.volume),
        volatility: Number(data.volatility),
        confidence: Number(data.confidence),
        calculatedAt: data.calculated_at,
        source: "txline",
        status:
          Date.now() - new Date(data.calculated_at).getTime() <= 10 * 60_000
            ? "live"
            : "last_verified",
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest, { params }: Context) {
  const { code } = await params;
  const market = findMarket(code);
  if (!market)
    return NextResponse.json(
      {
        error: {
          code: "MARKET_NOT_FOUND",
          message: "Nation market not found.",
        },
      },
      { status: 404 },
    );
  try {
    const body = (await request.json()) as { changes?: Partial<MarketInputs> };
    if (!body.changes || typeof body.changes !== "object")
      throw new Error("A changes object is required.");
    return NextResponse.json({
      data: simulateMarket(market, body.changes),
      meta: { simulated: true, persisted: false },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_SIMULATION",
          message: error instanceof Error ? error.message : "Invalid request.",
        },
      },
      { status: 400 },
    );
  }
}
