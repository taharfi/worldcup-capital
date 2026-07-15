import "server-only";
import { findMarket, nationMarkets } from "@/lib/market/data";
import { simulateMarket } from "@/lib/market/engine";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  fetchTxLineFixtures,
  fetchTxLineFixturesFrom,
  fetchTxLineOdds,
  fetchTxLineOddsAsOf,
  type TxLineOdds,
} from "@/lib/providers/txline";

const normalize = (name: string) => name.trim().toLowerCase();
const nationByName = (name?: string) =>
  name ? findMarketByName(name) : undefined;
function findMarketByName(name: string) {
  const aliases: Record<string, string> = {
    "united states": "USA",
    "united states of america": "USA",
    usa: "USA",
    iran: "IRN",
    "ir iran": "IRN",
    "south korea": "KOR",
    "korea republic": "KOR",
    "ivory coast": "CIV",
    "cote d'ivoire": "CIV",
    "côte d'ivoire": "CIV",
    "dr congo": "COD",
    "congo dr": "COD",
    "cape verde": "CPV",
    curacao: "CUW",
    "bosnia & herzegovina": "BIH",
    "czech republic": "CZE",
    turkey: "TUR",
    turkiye: "TUR",
    türkiye: "TUR",
  };
  const normalized = normalize(name);
  const code =
    aliases[normalized] ??
    nationMarkets.find((market) => normalize(market.name) === normalized)?.code;
  return findMarket(code ?? "");
}

function fixtureStartMs(value: unknown) {
  if (typeof value === "number")
    return value < 1_000_000_000_000 ? value * 1000 : value;
  const parsed = new Date(String(value)).getTime();
  return Number.isFinite(parsed) ? parsed : NaN;
}

export async function backfillTxLineWorldCup() {
  const windows = await Promise.all([
    fetchTxLineFixturesFrom(20615),
    fetchTxLineFixturesFrom(20645),
  ]);
  const fixtures = [
    ...new Map(
      windows
        .flat()
        .map((fixture) => [
          Number(fixture.FixtureId ?? fixture.fixtureId),
          fixture,
        ]),
    ).values(),
  ];
  const admin = createAdminClient();
  let recognizedFixtures = 0;
  let snapshotsWritten = 0;
  const failures: string[] = [];
  const unmatchedParticipants = new Set<string>();

  async function processFixture(fixture: (typeof fixtures)[number]) {
    const first = nationByName(fixture.Participant1);
    const second = nationByName(fixture.Participant2);
    if (fixture.Participant1 && !first)
      unmatchedParticipants.add(fixture.Participant1);
    if (fixture.Participant2 && !second)
      unmatchedParticipants.add(fixture.Participant2);
    const fixtureId = Number(fixture.FixtureId ?? fixture.fixtureId);
    const start = fixtureStartMs(fixture.StartTime);
    if (
      (!first && !second) ||
      !Number.isFinite(fixtureId) ||
      !Number.isFinite(start)
    )
      return;
    recognizedFixtures++;
    try {
      let line: TxLineOdds | undefined;
      for (const offset of [60_000, 3_600_000, 86_400_000, 259_200_000]) {
        line = fullMatchLine(
          await fetchTxLineOddsAsOf(fixtureId, start - offset),
        );
        if (line) break;
      }
      if (!line) return;
      const percentages = (line.Pct ?? []).map((value) => Number(value) / 100);
      for (const observation of [
        { market: first, probability: percentages[0] },
        { market: second, probability: percentages[2] },
      ]) {
        if (!observation.market || !Number.isFinite(observation.probability))
          continue;
        const quote = simulateMarket(observation.market, {
          impliedProbability: observation.probability,
          winProbability: observation.probability,
        });
        const calculatedAt = new Date(line.Ts).toISOString();
        const { error } = await admin.from("market_snapshots").upsert(
          {
            nation_code: quote.code,
            price: quote.price,
            previous_price: quote.previousPrice,
            change_percent: quote.changePercent,
            market_cap: quote.marketCap,
            volume: 0,
            volatility: quote.volatility,
            confidence: quote.inputs.confidence,
            inputs: quote.inputs,
            components: quote.components,
            calculated_at: calculatedAt,
          },
          { onConflict: "nation_code,calculated_at", ignoreDuplicates: true },
        );
        if (error) throw error;
        snapshotsWritten++;
      }
    } catch (error) {
      failures.push(
        `${fixtureId}: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }
  }

  for (let index = 0; index < fixtures.length; index += 6) {
    await Promise.all(fixtures.slice(index, index + 6).map(processFixture));
  }
  return {
    fixturesReceived: fixtures.length,
    recognizedFixtures,
    snapshotsWritten,
    unmatchedParticipants: [...unmatchedParticipants].sort(),
    failures: failures.slice(0, 20),
  };
}
function fullMatchLine(lines: TxLineOdds[]) {
  return lines
    .filter(
      (line) =>
        line.SuperOddsType === "1X2_PARTICIPANT_RESULT" &&
        line.MarketPeriod == null &&
        Array.isArray(line.Pct) &&
        line.Pct.length >= 3 &&
        line.Pct.every(
          (value) => value !== "NA" && Number.isFinite(Number(value)),
        ),
    )
    .sort((a, b) => {
      const aStable = a.Bookmaker?.toLowerCase().includes("stableprice")
        ? 1
        : 0;
      const bStable = b.Bookmaker?.toLowerCase().includes("stableprice")
        ? 1
        : 0;
      return bStable - aStable || b.Ts - a.Ts;
    })[0];
}

export async function ingestTxLineMarkets() {
  const fixtures = await fetchTxLineFixtures();
  const admin = createAdminClient();
  let recognizedFixtures = 0,
    snapshotsWritten = 0;
  const failures: string[] = [];
  for (const fixture of fixtures) {
    const first = nationByName(fixture.Participant1),
      second = nationByName(fixture.Participant2);
    const fixtureId = Number(fixture.FixtureId ?? fixture.fixtureId);
    if ((!first && !second) || !Number.isFinite(fixtureId)) continue;
    recognizedFixtures++;
    try {
      const line = fullMatchLine(await fetchTxLineOdds(fixtureId));
      if (!line) continue;
      const percentages = (line.Pct ?? []).map((v) => Number(v) / 100);
      const observations = [
        { market: first, probability: percentages[0] },
        { market: second, probability: percentages[2] },
      ];
      for (const observation of observations) {
        if (!observation.market || !Number.isFinite(observation.probability))
          continue;
        const quote = simulateMarket(observation.market, {
          impliedProbability: observation.probability,
          winProbability: observation.probability,
        });
        const calculatedAt = new Date(line.Ts).toISOString();
        const { error: eventError } = await admin.from("market_events").upsert(
          {
            nation_code: quote.code,
            type: "odds",
            label: `Consensus probability moved to ${(observation.probability * 100).toFixed(1)}%`,
            provider: "txline",
            provider_event_id: `${line.MessageId}:${quote.code}`,
            payload: {
              fixtureId,
              probability: observation.probability,
              source: line.Bookmaker,
            },
            occurred_at: calculatedAt,
          },
          {
            onConflict: "provider,provider_event_id",
            ignoreDuplicates: true,
          },
        );
        if (eventError) throw eventError;
        const { error: snapshotError } = await admin
          .from("market_snapshots")
          .upsert(
            {
              nation_code: quote.code,
              price: quote.price,
              previous_price: quote.previousPrice,
              change_percent: quote.changePercent,
              market_cap: quote.marketCap,
              volume: 0,
              volatility: quote.volatility,
              confidence: quote.inputs.confidence,
              inputs: quote.inputs,
              components: quote.components,
              calculated_at: calculatedAt,
            },
            { onConflict: "nation_code,calculated_at", ignoreDuplicates: true },
          );
        if (snapshotError) throw snapshotError;
        const { error: alertError } = await admin.rpc(
          "evaluate_market_alerts",
          { p_nation_code: quote.code, p_price: quote.price },
        );
        if (alertError && alertError.code !== "PGRST202") throw alertError;
        snapshotsWritten++;
      }
    } catch (error) {
      failures.push(
        `${fixtureId}: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }
  }
  return {
    fixturesReceived: fixtures.length,
    recognizedFixtures,
    snapshotsWritten,
    failures: failures.slice(0, 5),
  };
}
