"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { MagnifyingGlass, X } from "@phosphor-icons/react";

type Result = {
  code: string;
  name: string;
  flag: string;
  price: number | null;
  changePercent: number | null;
};
export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    const show = () => setOpen(true);
    window.addEventListener("keydown", key);
    window.addEventListener("open-market-search", show);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("open-market-search", show);
    };
  }, []);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50);
  }, [open]);
  const { data = [] } = useQuery<Result[]>({
    queryKey: ["search", query],
    queryFn: async () => {
      const r = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (!r.ok) throw new Error("Search unavailable");
      return (await r.json()).data;
    },
    enabled: open,
  });
  if (!open) return null;
  return (
    <div className="search-backdrop" onMouseDown={() => setOpen(false)}>
      <section
        className="search-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Search markets"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="search-input">
          <MagnifyingGlass />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search nations or market symbols…"
            aria-label="Search"
          />
          <button onClick={() => setOpen(false)} aria-label="Close">
            <X />
          </button>
        </div>
        <div className="search-results">
          <span className="search-label">
            {query ? "RESULTS" : "ACTIVE MARKETS"}
          </span>
          {data.map((r) => (
            <Link
              key={r.code}
              href={`/markets/${r.code.toLowerCase()}`}
              onClick={() => setOpen(false)}
            >
              <b className="search-flag">{r.flag}</b>
              <span>
                <strong>{r.name}</strong>
                <small>{r.code}</small>
              </span>
              <em>
                {r.price === null
                  ? "Awaiting TxLINE"
                  : `$${r.price.toFixed(2)}`}
              </em>
              <i
                className={
                  r.changePercent !== null && r.changePercent >= 0
                    ? "pos"
                    : "neg"
                }
              >
                {r.changePercent === null
                  ? "—"
                  : `${r.changePercent >= 0 ? "+" : ""}${r.changePercent.toFixed(2)}%`}
              </i>
            </Link>
          ))}
          {data.length === 0 && <p>No matching markets.</p>}
        </div>
        <footer>
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>ESC Close</span>
        </footer>
      </section>
    </div>
  );
}
