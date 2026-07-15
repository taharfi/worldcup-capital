import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { findMarket } from "@/lib/market/data";
import { calculateMarket } from "@/lib/market/engine";
import { PriceChart } from "@/components/market/price-chart";
import { LivePrice } from "@/components/market/live-price";
import { TradeTicket } from "@/components/trading/trade-ticket";
import { createAdminClient } from "@/lib/supabase/admin";
import "./market.css";
export default async function MarketPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params,
    market = findMarket(code);
  if (!market) notFound();
  const q = calculateMarket(market);
  const { data: snapshots } = await createAdminClient()
    .from("market_snapshots")
    .select(
      "price,change_percent,market_cap,confidence,volatility,calculated_at",
    )
    .eq("nation_code", q.code)
    .order("calculated_at", { ascending: false })
    .limit(200);
  const latest = snapshots?.[0];
  const quoteIsLive = Boolean(
    latest &&
    Date.now() - new Date(latest.calculated_at).getTime() <= 10 * 60_000,
  );
  const livePrice = latest ? Number(latest.price) : null;
  const liveChange = latest ? Number(latest.change_percent) : null;
  const history =
    snapshots && snapshots.length > 1
      ? [...snapshots].reverse().map((s) => ({
          time: s.calculated_at,
          price: Number(s.price),
          source: "live" as const,
        }))
      : [];
  return (
    <main className="country-page">
      <nav className="country-nav">
        <Link href="/">
          <ArrowLeft /> All markets
        </Link>
        {livePrice !== null && quoteIsLive ? (
          <TradeTicket
            code={q.code}
            name={q.name}
            flag={q.flag}
            price={livePrice}
          />
        ) : (
          <span>Trading closed · no current TxLINE quote</span>
        )}
      </nav>
      <header className="country-head">
        <div className="country-identity">
          <span>{q.flag}</span>
          <div>
            <small>{q.code} / NATIONAL TEAM MARKET</small>
            <h1>{q.name}</h1>
          </div>
        </div>
        <div className="country-quote">
          {livePrice !== null && liveChange !== null ? (
            <>
              <LivePrice code={q.code} initial={livePrice} />
              <em className={liveChange >= 0 ? "pos" : "neg"}>
                {liveChange >= 0 ? "+" : ""}
                {liveChange.toFixed(2)}% today
              </em>
            </>
          ) : (
            <>
              <b>Awaiting TxLINE</b>
              <em>No verified provider quote</em>
            </>
          )}
        </div>
      </header>
      <section className="country-grid">
        <article className="price-panel">
          <div className="chart-toolbar">
            <span>
              <i />{" "}
              {latest
                ? quoteIsLive
                  ? "LIVE TXLINE PRICE"
                  : "LAST VERIFIED TXLINE PRICE"
                : "TXLINE DATA PENDING"}
            </span>
            <div>
              <b>1D</b>
            </div>
          </div>
          {history.length > 1 ? (
            <PriceChart data={history} />
          ) : (
            <div className="replay-empty">
              <b>Provider history unavailable</b>
              <p>
                TxLINE must supply at least two snapshots before a chart is
                displayed.
              </p>
            </div>
          )}
          <p className="provenance">
            <ShieldCheck />{" "}
            {latest
              ? `${snapshots?.length ?? 0} database snapshots loaded.`
              : "No modeled price is being used. This market remains unavailable until TxLINE supplies data."}
          </p>
        </article>
        <aside>
          <div className="metric">
            <small>MARKET CAP</small>
            <b>
              {latest
                ? `$${(Number(latest.market_cap) / 1e9).toFixed(2)}B`
                : "—"}
            </b>
          </div>
          <div className="metric">
            <small>CONFIDENCE</small>
            <b>{latest ? `${Number(latest.confidence).toFixed(0)}%` : "—"}</b>
          </div>
          <div className="metric">
            <small>VOLATILITY</small>
            <b>{latest ? Number(latest.volatility).toFixed(1) : "—"}</b>
          </div>
          <div className="metric">
            <small>WIN PROBABILITY</small>
            <b>—</b>
          </div>
        </aside>
      </section>
      {latest && (
        <section className="analysis">
          <div>
            <small>MARKET INTELLIGENCE</small>
            <h2>
              {q.name} has a verified <em>TxLINE</em> market snapshot.
            </h2>
            <p>
              This market is tradable because a persisted provider quote is
              available. No modeled fallback is used for order display.
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
