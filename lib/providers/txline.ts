const DEFAULT_ORIGIN = "https://txline-dev.txodds.com";
const REQUEST_TIMEOUT_MS = 15_000;

type GuestSession = { token: string; expiresAt: number };
export type TxLineFixture = {
  FixtureId?: number;
  fixtureId?: number;
  Participant1?: string;
  Participant2?: string;
  StartTime?: string | number;
  GameState?: number;
  gameState?: number;
  [key: string]: unknown;
};
export type TxLineOdds = {
  FixtureId: number;
  MessageId: string;
  Ts: number;
  Bookmaker?: string;
  SuperOddsType?: string;
  MarketPeriod?: string | null;
  PriceNames?: string[];
  Prices?: number[];
  Pct?: string[];
  InRunning?: boolean;
};

let guestSession: GuestSession | null = null;

function config() {
  const origin = (process.env.TXLINE_API_URL || DEFAULT_ORIGIN).replace(
    /\/$/,
    "",
  );
  const apiToken = process.env.TXLINE_API_TOKEN || process.env.TXLINE_API_KEY;
  if (!apiToken) throw new Error("TXLINE_API_TOKEN is not configured.");
  return { origin, apiToken };
}

async function createGuestSession(origin: string): Promise<GuestSession> {
  const response = await fetch(`${origin}/auth/guest/start`, {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok)
    throw new Error(
      `TxLINE guest authentication returned HTTP ${response.status}.`,
    );
  const body: unknown = await response.json();
  if (
    !body ||
    typeof body !== "object" ||
    !("token" in body) ||
    typeof body.token !== "string"
  )
    throw new Error(
      "TxLINE guest authentication returned an invalid response.",
    );
  return { token: body.token, expiresAt: Date.now() + 4 * 60_000 };
}

async function guestJwt(origin: string, force = false) {
  if (force || !guestSession || guestSession.expiresAt <= Date.now())
    guestSession = await createGuestSession(origin);
  return guestSession.token;
}

export async function txLineRequest<T>(path: string): Promise<T> {
  const { origin, apiToken } = config();
  const execute = async (refresh = false) =>
    fetch(`${origin}/api/${path.replace(/^\//, "")}`, {
      headers: {
        Authorization: `Bearer ${await guestJwt(origin, refresh)}`,
        "X-Api-Token": apiToken,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  let response = await execute();
  if (response.status === 401 || response.status === 403)
    response = await execute(true);
  if (!response.ok)
    throw new Error(`TxLINE returned HTTP ${response.status} for ${path}.`);
  return response.json() as Promise<T>;
}

export async function fetchTxLineFixtures(): Promise<TxLineFixture[]> {
  // Mainnet free-tier entitlements are competition-scoped. Competition 72 is
  // the World Cup bundle used by TxLINE's official mainnet example.
  const isMainnet =
    (process.env.TXLINE_API_URL || DEFAULT_ORIGIN).replace(/\/$/, "") ===
    "https://txline.txodds.com";
  const fixtures = await txLineRequest<unknown>(
    isMainnet ? "fixtures/snapshot?competitionId=72" : "fixtures/snapshot",
  );
  if (!Array.isArray(fixtures))
    throw new Error("TxLINE fixtures response is not an array.");
  return fixtures.filter((item): item is TxLineFixture =>
    Boolean(
      item &&
      typeof item === "object" &&
      ("FixtureId" in item || "fixtureId" in item),
    ),
  );
}

export async function fetchTxLineFixturesFrom(
  startEpochDay: number,
): Promise<TxLineFixture[]> {
  const fixtures = await txLineRequest<unknown>(
    `fixtures/snapshot?competitionId=72&startEpochDay=${startEpochDay}`,
  );
  if (!Array.isArray(fixtures))
    throw new Error("TxLINE historical fixtures response is not an array.");
  return fixtures.filter((item): item is TxLineFixture =>
    Boolean(
      item &&
      typeof item === "object" &&
      ("FixtureId" in item || "fixtureId" in item),
    ),
  );
}

export async function fetchTxLineOdds(
  fixtureId: number,
): Promise<TxLineOdds[]> {
  const odds = await txLineRequest<unknown>(`odds/snapshot/${fixtureId}`);
  if (!Array.isArray(odds))
    throw new Error(`TxLINE odds response for ${fixtureId} is not an array.`);
  return odds.filter((item): item is TxLineOdds =>
    Boolean(
      item && typeof item === "object" && "MessageId" in item && "Pct" in item,
    ),
  );
}

export async function fetchTxLineOddsAsOf(
  fixtureId: number,
  asOf: number,
): Promise<TxLineOdds[]> {
  const odds = await txLineRequest<unknown>(
    `odds/snapshot/${fixtureId}?asOf=${Math.trunc(asOf)}`,
  );
  if (!Array.isArray(odds))
    throw new Error(
      `TxLINE historical odds response for ${fixtureId} is not an array.`,
    );
  return odds.filter((item): item is TxLineOdds =>
    Boolean(
      item && typeof item === "object" && "MessageId" in item && "Pct" in item,
    ),
  );
}
