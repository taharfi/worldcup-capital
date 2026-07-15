import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in to trade." } },
      { status: 401 },
    );
  try {
    const b = (await request.json()) as {
      nationCode?: string;
      side?: "buy" | "sell";
      quantity?: number;
      idempotencyKey?: string;
    };
    if (
      !b.nationCode ||
      !b.side ||
      !Number.isFinite(b.quantity) ||
      !b.idempotencyKey
    )
      throw new Error(
        "A valid market, side, quantity, and idempotency key are required.",
      );
    const { data: quote } = await supabase
      .from("market_snapshots")
      .select("id,calculated_at")
      .eq("nation_code", b.nationCode.toUpperCase())
      .order("calculated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (
      !quote ||
      Date.now() - new Date(quote.calculated_at).getTime() > 10 * 60_000
    )
      return NextResponse.json(
        {
          error: {
            code: "TXLINE_DATA_PENDING",
            message:
              "Trading is disabled until TxLINE supplies a current verified quote.",
          },
        },
        { status: 409 },
      );
    const { data, error } = await supabase.rpc("execute_market_order", {
      p_nation_code: b.nationCode,
      p_side: b.side,
      p_quantity: b.quantity,
      p_idempotency_key: b.idempotencyKey,
    });
    if (error) {
      const known =
        error.message.includes("Insufficient") ||
        error.message.includes("Quantity");
      return NextResponse.json(
        { error: { code: "ORDER_REJECTED", message: error.message } },
        { status: known ? 422 : 500 },
      );
    }
    return NextResponse.json({ data }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_ORDER",
          message: e instanceof Error ? e.message : "Invalid order.",
        },
      },
      { status: 400 },
    );
  }
}
