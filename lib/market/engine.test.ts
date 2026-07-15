import { describe, expect, it } from "vitest";
import { calculateMarket, simulateMarket } from "./engine";
import { nationMarkets } from "./data";

describe("market engine", () => {
  it("is deterministic for identical inputs", () => {
    expect(calculateMarket(nationMarkets[0], "fixed")).toEqual(calculateMarket(nationMarkets[0], "fixed"));
  });
  it("prices a win scenario above the current scenario", () => {
    const market = nationMarkets[0];
    expect(simulateMarket(market, { goalsFor: 2, winProbability: .9 }).price).toBeGreaterThan(calculateMarket(market).price);
  });
  it("rejects impossible probability values", () => {
    expect(() => simulateMarket(nationMarkets[0], { winProbability: 2 })).toThrow();
  });
});
