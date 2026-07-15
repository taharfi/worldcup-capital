"use client";
import { useEffect, useState } from "react";
import { nationMarkets } from "@/lib/market/data";
type Alert = {
  id: string;
  nation_code: string;
  direction: string;
  target_price: number;
  active: boolean;
  triggered_at?: string;
};
const codes = nationMarkets.map((market) => market.code).sort();
export function AlertManager() {
  const [alerts, setAlerts] = useState<Alert[]>([]),
    [code, setCode] = useState("MAR"),
    [direction, setDirection] = useState("above"),
    [price, setPrice] = useState("75"),
    [error, setError] = useState("");
  async function load() {
    const r = await fetch("/api/alerts");
    if (r.ok) setAlerts((await r.json()).data);
  }
  useEffect(() => {
    void load();
  }, []);
  async function create() {
    setError("");
    const r = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nationCode: code,
        direction,
        targetPrice: Number(price),
      }),
    });
    if (!r.ok) {
      setError((await r.json()).error.message);
      return;
    }
    await load();
  }
  async function remove(id: string) {
    await fetch(`/api/alerts?id=${id}`, { method: "DELETE" });
    await load();
  }
  return (
    <div className="alert-manager">
      <div className="alert-form">
        <select value={code} onChange={(e) => setCode(e.target.value)}>
          {codes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
        >
          <option value="above">Rises above</option>
          <option value="below">Falls below</option>
        </select>
        <label>
          $
          <input
            value={price}
            inputMode="decimal"
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <button onClick={create}>Create alert</button>
      </div>
      {error && <p className="alert-error">{error}</p>}
      <div>
        {alerts.map((a) => (
          <article key={a.id}>
            <i className={a.active ? "active" : ""} />
            <span>
              <b>
                {a.nation_code} {a.direction} $
                {Number(a.target_price).toFixed(2)}
              </b>
              <small>
                {a.active
                  ? "Monitoring live market"
                  : `Triggered ${a.triggered_at ? new Date(a.triggered_at).toLocaleString() : ""}`}
              </small>
            </span>
            <button onClick={() => remove(a.id)}>Remove</button>
          </article>
        ))}
        {!alerts.length && <p className="empty">No alerts configured.</p>}
      </div>
    </div>
  );
}
