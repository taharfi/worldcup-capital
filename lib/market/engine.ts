import type { MarketInputs, MarketSnapshot, NationMarket, PriceComponents, TournamentStage } from "./types";

const STAGE_VALUE: Record<TournamentStage, number> = {
  group: 0, "round-of-16": 0.035, "quarter-final": 0.075, "semi-final": 0.13,
  final: 0.2, champion: 0.32, eliminated: -0.38,
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const money = (value: number) => Math.round(value * 100) / 100;

export function validateInputs(input: MarketInputs): void {
  const probabilities = [input.winProbability, input.previousWinProbability, input.impliedProbability];
  if (probabilities.some((value) => value < 0 || value > 1)) throw new Error("Probabilities must be between 0 and 1.");
  if (input.confidence < 0 || input.confidence > 100 || input.previousConfidence < 0 || input.previousConfidence > 100) throw new Error("Confidence must be between 0 and 100.");
  if ([input.goalsFor, input.goalsAgainst, input.redCards, input.opponentRedCards].some((value) => !Number.isInteger(value) || value < 0)) throw new Error("Goals and cards must be non-negative integers.");
  if (input.injuryImpact < 0 || input.injuryImpact > 1) throw new Error("Injury impact must be between 0 and 1.");
}

export function calculateComponents(input: MarketInputs): PriceComponents {
  validateInputs(input);
  return {
    probability: (input.winProbability - input.previousWinProbability) * 0.42,
    oddsConsensus: (input.impliedProbability - input.previousWinProbability) * 0.14,
    expectedGoals: clamp(input.expectedGoals - input.opponentExpectedGoals, -3, 3) * 0.025,
    matchState: clamp(input.goalsFor - input.goalsAgainst, -4, 4) * 0.045,
    discipline: clamp(input.opponentRedCards - input.redCards, -2, 2) * 0.035,
    injuries: -input.injuryImpact * 0.1,
    confidence: ((input.confidence - input.previousConfidence) / 100) * 0.1,
    tournament: STAGE_VALUE[input.stage],
  };
}

export function calculateMarket(nation: NationMarket, calculatedAt = new Date().toISOString()): MarketSnapshot {
  const components = calculateComponents(nation.inputs);
  const rawMovement = Object.values(components).reduce((total, value) => total + value, 0);
  const boundedMovement = clamp(rawMovement, -0.45, 0.45);
  const fairValue = nation.basePrice * (1 + boundedMovement);
  const price = money(nation.previousPrice * 0.35 + fairValue * 0.65);
  const change = money(price - nation.previousPrice);
  const changePercent = money((change / nation.previousPrice) * 100);
  const volatility = money(clamp(Math.abs(rawMovement) * 100 + Math.abs(nation.inputs.expectedGoals - nation.inputs.opponentExpectedGoals) * 2.5, 1, 100));
  return {
    ...nation, price, change, changePercent, components, volatility,
    marketCap: Math.round(price * nation.circulatingShares),
    risk: volatility >= 22 ? "high" : volatility >= 11 ? "moderate" : "low",
    sentiment: changePercent > 1 ? "bullish" : changePercent < -1 ? "bearish" : "neutral",
    calculatedAt,
  };
}

export function simulateMarket(nation: NationMarket, changes: Partial<MarketInputs>): MarketSnapshot {
  return calculateMarket({ ...nation, inputs: { ...nation.inputs, ...changes } });
}
