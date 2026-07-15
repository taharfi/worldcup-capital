export type TournamentStage = "group" | "round-of-16" | "quarter-final" | "semi-final" | "final" | "champion" | "eliminated";

export interface MarketInputs {
  winProbability: number;
  previousWinProbability: number;
  impliedProbability: number;
  expectedGoals: number;
  opponentExpectedGoals: number;
  goalsFor: number;
  goalsAgainst: number;
  redCards: number;
  opponentRedCards: number;
  injuryImpact: number;
  confidence: number;
  previousConfidence: number;
  stage: TournamentStage;
}

export interface NationMarket {
  code: string;
  name: string;
  flag: string;
  basePrice: number;
  circulatingShares: number;
  previousPrice: number;
  inputs: MarketInputs;
}

export interface PriceComponents {
  probability: number;
  oddsConsensus: number;
  expectedGoals: number;
  matchState: number;
  discipline: number;
  injuries: number;
  confidence: number;
  tournament: number;
}

export interface MarketSnapshot extends NationMarket {
  price: number;
  change: number;
  changePercent: number;
  marketCap: number;
  volatility: number;
  risk: "low" | "moderate" | "high";
  sentiment: "bearish" | "neutral" | "bullish";
  components: PriceComponents;
  calculatedAt: string;
}

export interface MarketEvent {
  id: string;
  nationCode: string;
  type: "goal" | "card" | "injury" | "odds" | "stage" | "confidence";
  label: string;
  occurredAt: string;
  inputs: Partial<MarketInputs>;
}
