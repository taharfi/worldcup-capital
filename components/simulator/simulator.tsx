"use client";
import { useState } from "react";
import { nationMarkets } from "@/lib/market/data";
const nations = nationMarkets.map((market) => market.code).sort();
export function Simulator() {
  const [code, setCode] = useState("MAR"),
    [prob, setProb] = useState(75),
    [goals, setGoals] = useState(2),
    [result, setResult] = useState<{
      price: number;
      changePercent: number;
      sentiment: string;
    } | null>(null);
  async function run() {
    const r = await fetch(`/api/markets/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        changes: {
          winProbability: prob / 100,
          impliedProbability: prob / 100,
          goalsFor: goals,
        },
      }),
    });
    if (r.ok) setResult((await r.json()).data);
  }
  return (
    <div className="simulator">
      <div className="sim-controls">
        <label>
          NATION
          <select value={code} onChange={(e) => setCode(e.target.value)}>
            {nations.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          WIN PROBABILITY <b>{prob}%</b>
          <input
            type="range"
            min="5"
            max="95"
            value={prob}
            onChange={(e) => setProb(Number(e.target.value))}
          />
        </label>
        <label>
          GOALS SCORED <b>{goals}</b>
          <input
            type="range"
            min="0"
            max="6"
            value={goals}
            onChange={(e) => setGoals(Number(e.target.value))}
          />
        </label>
        <button onClick={run}>Run scenario</button>
      </div>
      {result && (
        <div className="sim-result">
          <small>SIMULATED FAIR VALUE</small>
          <b>${result.price.toFixed(2)}</b>
          <em className={result.changePercent >= 0 ? "pos" : "neg"}>
            {result.changePercent >= 0 ? "+" : ""}
            {result.changePercent.toFixed(2)}%
          </em>
          <p>
            {result.sentiment} scenario · Not persisted and never used for order
            execution.
          </p>
        </div>
      )}
    </div>
  );
}
