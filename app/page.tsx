"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Area, AreaChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  ArrowUpRight,
  Bell,
  CaretDown,
  ChartLineUp,
  Command,
  GlobeHemisphereWest,
  MagnifyingGlass,
  ShieldCheck,
  TrendUp,
  Wallet,
} from "@phosphor-icons/react";

const nations = [
  {
    code: "MAR",
    flag: "🇲🇦",
    name: "Morocco",
    price: 72.48,
    change: 4.82,
    cap: "$6.8B",
    x: 47,
    y: 43,
  },
  {
    code: "ESP",
    flag: "🇪🇸",
    name: "Spain",
    price: 86.12,
    change: 3.16,
    cap: "$9.4B",
    x: 44,
    y: 35,
  },
  {
    code: "ARG",
    flag: "🇦🇷",
    name: "Argentina",
    price: 91.4,
    change: 1.84,
    cap: "$11.2B",
    x: 31,
    y: 76,
  },
  {
    code: "FRA",
    flag: "🇫🇷",
    name: "France",
    price: 88.26,
    change: -2.1,
    cap: "$10.7B",
    x: 48,
    y: 32,
  },
  {
    code: "BRA",
    flag: "🇧🇷",
    name: "Brazil",
    price: 83.65,
    change: -0.72,
    cap: "$10.1B",
    x: 34,
    y: 62,
  },
  {
    code: "ENG",
    flag: "🇬🇧",
    name: "England",
    price: 79.84,
    change: 2.4,
    cap: "$8.9B",
    x: 46,
    y: 26,
  },
];

const chart = [
  38, 39, 38.6, 41, 40.4, 43, 42.2, 45, 46.3, 44.8, 48, 50, 49, 53, 54, 57, 56,
  61, 63, 62, 67, 66, 70, 72.48,
].map((v, i) => ({ t: String(i), v }));
type LiveMarket = {
  code: string;
  flag: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  marketCap: number;
  volume: number;
  volatility: number;
  confidence: number;
  source: string;
  calculatedAt: string | null;
};
type MarketPayload = {
  data: LiveMarket[];
  history: { t: string; v: number }[];
  stats: {
    marketCap: number;
    volume24h: number;
    confidence: number;
    tradeCount: number;
  } | null;
  meta: { source: string; calculatedAt: string };
};

function Logo() {
  return (
    <div className="logo">
      <span className="mark">
        <i />
        <i />
        <i />
      </span>
      <span>
        WorldCup <b>Capital</b>
      </span>
    </div>
  );
}

function Spark({ up = true }: { up?: boolean }) {
  const d = up
    ? "M1 24 C9 21, 11 25, 18 17 S29 19, 34 10 S44 7, 53 2"
    : "M1 5 C8 8, 13 4, 19 12 S31 9, 37 18 S45 18, 53 25";
  return (
    <svg viewBox="0 0 54 28" aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke={up ? "#177a52" : "#b54747"}
        strokeWidth="1.7"
      />
    </svg>
  );
}

function WorldMap({ liveCount }: { liveCount: number }) {
  const dots = [
    ...nations,
    { x: 70, y: 55 },
    { x: 79, y: 72 },
    { x: 58, y: 64 },
    { x: 24, y: 43 },
    { x: 15, y: 36 },
    { x: 74, y: 35 },
  ];
  return (
    <div className="map" aria-label="Live global football markets">
      <svg viewBox="0 0 1000 520" role="img">
        <defs>
          <pattern
            id="grid"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r="1" fill="#26302d" />
          </pattern>
        </defs>
        <rect width="1000" height="520" fill="url(#grid)" opacity=".65" />
        <path
          className="land"
          d="M75 125l65-52 92 6 44 36-21 34 34 39-40 20-35 70-43-25-31-70-60-17zm225 203 52-34 53 23 25 87-49 93-29-69zm168-221 43-25 79 8 33 24 78-10 77 30 95 5 60 53-23 58-71 7-37 49-68 8-44-35-57 5-28-51-66-22-43 12-45-54 44-25zm188 207 59 24 31 72-54 52-38-56zm190 97 59-19 53 35-47 44-63-18z"
        />
      </svg>
      {dots.map((d, i) => (
        <span
          key={i}
          className={`mapdot ${i < 6 ? "active" : ""}`}
          style={{ left: `${d.x}%`, top: `${d.y}%` }}
        >
          {i < 6 && <em>{(d as (typeof nations)[0]).code}</em>}
        </span>
      ))}
      <div className="map-status">
        <span /> {liveCount} provider-priced markets
      </div>
    </div>
  );
}

export default function Home() {
  const [tab, setTab] = useState("Overview");
  const { data: marketData } = useQuery<MarketPayload>({
    queryKey: ["live-markets"],
    queryFn: async () => {
      const r = await fetch("/api/markets", { cache: "no-store" });
      if (!r.ok) throw new Error("Markets unavailable");
      return r.json();
    },
    refetchInterval: 15_000,
  });
  const liveNations = (marketData?.data ?? []).map((n) => ({
    ...n,
    change: n.changePercent,
    cap: `$${(n.marketCap / 1e9).toFixed(1)}B`,
  }));
  const liveTicker = [...liveNations, ...liveNations],
    liveChart = marketData?.history ?? [];
  const rankedMarkets = useMemo(() => {
    const rows = [...liveNations];
    if (tab === "Gainers")
      rows.sort((a, b) => b.changePercent - a.changePercent);
    else if (tab === "Volume") rows.sort((a, b) => b.volume - a.volume);
    else if (tab === "Volatility")
      rows.sort((a, b) => b.volatility - a.volatility);
    else
      rows.sort(
        (a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent),
      );
    return rows.slice(0, 3);
  }, [liveNations, tab]);
  const indexValue = liveChart.at(-1)?.v ?? 0,
    indexStart = liveChart[0]?.v ?? indexValue,
    indexChange = indexStart
      ? ((indexValue - indexStart) / indexStart) * 100
      : 0;
  return (
    <main>
      <nav>
        <Logo />
        <div className="navlinks">
          <Link href="/markets">Markets</Link>
          <Link href="/news">Insights</Link>
          <Link href="/leaderboard">Leaderboard</Link>
        </div>
        <div className="actions">
          <button
            className="iconbtn"
            aria-label="Search"
            onClick={() =>
              window.dispatchEvent(new Event("open-market-search"))
            }
          >
            <MagnifyingGlass size={18} />
            <kbd>⌘ K</kbd>
          </button>
          <Link className="bell" aria-label="Notifications" href="/alerts">
            <Bell size={18} />
            <i />
          </Link>
          <Link className="connect" href="/auth">
            <Wallet size={17} />
            Connect
          </Link>
        </div>
      </nav>
      <div className="ticker">
        <div className="ticker-run">
          {liveTicker.map((n, i) => (
            <span key={i}>
              <b>
                {n.flag} {n.code}
              </b>{" "}
              ${n.price.toFixed(2)}{" "}
              <i className={n.changePercent >= 0 ? "pos" : "neg"}>
                {n.changePercent >= 0 ? "+" : ""}
                {n.changePercent.toFixed(2)}%
              </i>
            </span>
          ))}
        </div>
      </div>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span /> Verified provider markets
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
          >
            The world’s game.
            <br />
            <em>Now a market.</em>
          </motion.h1>
          <p>
            Trade national teams as performance assets. Prices move with every
            goal, probability shift, and defining moment.
          </p>
          <div className="hero-buttons">
            <Link className="primary" href="/markets">
              Enter the market <ArrowUpRight size={17} />
            </Link>
            <Link className="watch" href="/simulator">
              Watch how it works <span>▶</span>
            </Link>
          </div>
          <div className="proof">
            <span>
              <ShieldCheck size={18} /> Auditable pricing
            </span>
            <span>
              <GlobeHemisphereWest size={18} /> {liveNations.length}{" "}
              TxLINE-priced markets
            </span>
            <span>
              <TrendUp size={18} /> Real-time signals
            </span>
          </div>
        </div>
        <motion.div
          className="map-wrap"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15 }}
        >
          <WorldMap
            liveCount={liveNations.filter((n) => n.source === "txline").length}
          />
          {liveNations.slice(0, 2).map((n, i) => (
            <div className={`float-card fc${i + 1}`} key={n.code}>
              <span>{n.flag}</span>
              <div>
                <small>{n.name}</small>
                <b>${n.price.toFixed(2)}</b>
              </div>
              <i className={n.changePercent >= 0 ? "" : "neg"}>
                {n.changePercent >= 0 ? "+" : ""}
                {n.changePercent.toFixed(2)}%
              </i>
            </div>
          ))}
        </motion.div>
      </section>

      <section className="dashboard" id="markets">
        <header>
          <div>
            <div className="section-label">GLOBAL EXCHANGE</div>
            <h2>Market overview</h2>
          </div>
          <div className="market-meta">
            <span>
              <i />{" "}
              {marketData?.meta.source === "supabase-live"
                ? "Connected"
                : "Modeled fallback"}
            </span>
            <b>
              {marketData?.meta.calculatedAt
                ? `Updated ${new Date(marketData.meta.calculatedAt).toLocaleTimeString()}`
                : "Connecting..."}
            </b>
          </div>
        </header>
        <div className="tabs">
          {["Overview", "Gainers", "Volume", "Volatility"].map((t) => (
            <button
              className={tab === t ? "on" : ""}
              onClick={() => setTab(t)}
              key={t}
            >
              {t}
            </button>
          ))}
          <Link className="filter" href="/markets">
            All nations <CaretDown />
          </Link>
        </div>
        <div className="market-grid">
          <article className="chart-card">
            <div className="chart-head">
              <div>
                <small>LIVE MARKET INDEX</small>
                <h3>
                  {indexValue.toFixed(2)}{" "}
                  <span className={indexChange >= 0 ? "pos" : "neg"}>
                    {indexChange >= 0 ? "+" : ""}
                    {indexChange.toFixed(2)}%
                  </span>
                </h3>
              </div>
              <div className="ranges">
                <b>1D</b>
                <span>1W</span>
                <span>1M</span>
                <span>ALL</span>
              </div>
            </div>
            <div className="chart-area">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={liveChart}>
                  <defs>
                    <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#177a52" stopOpacity=".22" />
                      <stop offset="1" stopColor="#177a52" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    contentStyle={{
                      background: "#121715",
                      border: "1px solid #26302d",
                      borderRadius: 4,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="v"
                    stroke="#2b9a70"
                    strokeWidth={2}
                    fill="url(#area)"
                    isAnimationActive
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="axis">
              <span>09:00</span>
              <span>12:00</span>
              <span>15:00</span>
              <span>18:00</span>
              <span>NOW</span>
            </div>
          </article>
          <article className="leaders">
            <div className="card-title">
              <div>
                <ChartLineUp />{" "}
                {tab === "Overview"
                  ? "Top movers"
                  : `Top by ${tab.toLowerCase()}`}
              </div>
              <Link href="/markets">
                View all <ArrowUpRight />
              </Link>
            </div>
            {rankedMarkets.map((n, i) => (
              <div className="leader" key={n.code}>
                <span className="rank">0{i + 1}</span>
                <span className="flag">{n.flag}</span>
                <div className="nation">
                  <b>{n.name}</b>
                  <small>
                    {n.code} · {n.cap}
                  </small>
                </div>
                <Spark />
                <div className="quote">
                  <b>${n.price.toFixed(2)}</b>
                  <small className={n.changePercent >= 0 ? "pos" : "neg"}>
                    {n.changePercent >= 0 ? "+" : ""}
                    {n.changePercent.toFixed(2)}%
                  </small>
                </div>
              </div>
            ))}
          </article>
        </div>
        <div className="stats">
          <div>
            <small>GLOBAL MARKET CAP</small>
            <b>${((marketData?.stats?.marketCap ?? 0) / 1e9).toFixed(2)}B</b>
            <span>
              {marketData ? `${marketData.data.length} markets` : "Loading"}
            </span>
          </div>
          <div>
            <small>24H VOLUME</small>
            <b>
              $
              {(marketData?.stats?.volume24h ?? 0).toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </b>
            <span>{marketData?.stats?.tradeCount ?? 0} trades</span>
          </div>
          <div>
            <small>MARKET CONFIDENCE</small>
            <b>
              {(marketData?.stats?.confidence ?? 0).toFixed(0)} <em>/ 100</em>
            </b>
            <span>Provider confidence</span>
          </div>
          <div>
            <small>DATA SOURCE</small>
            <b>
              {marketData?.meta.source === "supabase-live"
                ? "SUPABASE"
                : "MODEL"}
            </b>
            <span>
              {liveNations.filter((n) => n.source === "txline").length} TXLINE
              prices
            </span>
          </div>
        </div>
      </section>

      <section className="signal" id="insights">
        <div>
          <span className="section-label">PROVIDER COVERAGE</span>
          <h2>
            Every moment,
            <br />
            priced in.
          </h2>
        </div>
        <p>
          Only persisted TxLINE snapshots are displayed as prices. Teams without
          provider coverage remain unavailable.
        </p>
        <div className="event-card">
          <div className="event-top">
            <span className="pulse" /> TXLINE STATUS <time>NOW</time>
          </div>
          <div className="event-main">
            <span>◎</span>
            <div>
              <small>VERIFIED COVERAGE</small>
              <b>{liveNations.length} of 48 teams currently priced</b>
              <p>
                Coverage expands automatically when TxLINE publishes eligible
                fixture odds.
              </p>
            </div>
          </div>
          <div className="price-impact">
            <span>FALLBACK POLICY</span>
            <b>
              NO MODEL <em>STRICT</em>
            </b>
          </div>
        </div>
      </section>
      <footer>
        <Logo />
        <p>Football’s global financial market.</p>
        <span>© 2026 WorldCup Capital</span>
      </footer>
    </main>
  );
}
