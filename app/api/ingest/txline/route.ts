import { NextRequest, NextResponse } from "next/server";
import {
  backfillTxLineWorldCup,
  ingestTxLineMarkets,
} from "@/lib/ingestion/txline-market";
import { logger } from "@/lib/observability/logger";
async function run(request: NextRequest) {
  const secret = process.env.CRON_SECRET || process.env.INGEST_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Valid ingestion credentials required.",
        },
      },
      { status: 401 },
    );
  try {
    const backfill =
      request.nextUrl.searchParams.get("backfill") === "world-cup";
    const result = backfill
      ? await backfillTxLineWorldCup()
      : await ingestTxLineMarkets();
    logger.info("txline.ingestion.complete", {
      received: result.fixturesReceived,
      written: result.snapshotsWritten,
      failures: result.failures.length,
    });
    return NextResponse.json({
      data: result,
      meta: {
        provider: "txline",
        network: (process.env.TXLINE_API_URL ?? "").includes("dev")
          ? "devnet"
          : "mainnet",
        authenticated: true,
        persisted: true,
      },
    });
  } catch (error) {
    logger.error("txline.ingestion.failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json(
      {
        error: {
          code: "PROVIDER_ERROR",
          message:
            error instanceof Error ? error.message : "Provider unavailable.",
        },
      },
      { status: 502 },
    );
  }
}
export const POST = run;
export const GET = run;
