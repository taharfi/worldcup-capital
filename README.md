# WorldCup Capital

**A TxLINE-powered football stock market for all 48 World Cup nations.**

[Live application](https://worldcup-capital.vercel.app)

WorldCup Capital turns tournament expectations into an interactive market experience. Users can discover national-team markets, inspect verified TxLINE pricing, open paper-trading positions, monitor portfolio performance, set alerts, replay market history, and compete on a leaderboard.

## Product highlights

- All 48 World Cup national-team markets
- TxLINE live and latest-verified market prices
- Explicit price-source and freshness labels
- Server-side rejection of stale trade quotes
- Buy and sell paper-trading positions
- Portfolio exposure and profit-and-loss tracking
- Price alerts, market replay, and trading simulator
- Global leaderboard and tournament news
- Google and anonymous authentication through Supabase
- Non-custodial Solana wallet ownership verification
- Automated five-minute ingestion on Vercel Pro

## Architecture

```text
TxLINE API ──> authenticated ingestion route ──> Supabase/Postgres
                                                      │
Browser ──> Next.js App Router ──> server APIs ───────┤
   │                                                  │
   └── Google/anonymous auth + Solana signatures ─────┘
```

- **Frontend and API:** Next.js 15, React 19, TypeScript
- **Data and authentication:** Supabase Postgres, Auth, Row Level Security
- **Market data:** TxLINE production API
- **Wallet verification:** Solana Web3, TweetNaCl, Base58
- **UI:** Framer Motion, Recharts, Phosphor Icons
- **Testing:** Vitest and TypeScript
- **Hosting:** Vercel with scheduled ingestion

## TxLINE integration

The ingestion pipeline retrieves World Cup fixtures and demargined pricing from TxLINE, reconciles provider participant names with the 48 supported national teams, and persists timestamped provider snapshots.

The interface distinguishes:

- **Live TxLINE price:** a recently ingested provider quote.
- **Latest verified:** the most recent persisted TxLINE value when no fresh update is available.
- **Unavailable:** no verified provider value exists.

The display layer never substitutes a modeled fallback for TxLINE data. Order creation applies a stricter rule: a quote must be no more than ten minutes old, and this validation is enforced on the server rather than trusted to the browser.

## Authentication and wallet safety

Supabase supports Google OAuth and temporary anonymous accounts. Wallet linking uses a short-lived server-generated challenge. The user signs the exact challenge with a Solana wallet, and the server verifies the signature before recording the public address.

The application never requests a recovery phrase or private key, and the verification signature does not authorize a blockchain transaction.

## Local development

Requirements:

- Node.js 20 or newer
- A Supabase project
- Authorized TxLINE API access

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Configure the variables documented in [.env.example](./.env.example). Never commit real values. Production should use a private Supabase server key, distinct random ingestion and cron secrets, an authorized TxLINE token, and a trusted Solana RPC endpoint.

## Database setup

SQL migrations live in [`supabase/migrations`](./supabase/migrations). Apply them in filename order through the Supabase CLI or SQL editor. They establish the core schema, realtime market tables, trading engine, wallet challenges, product features, and the 48-team World Cup market universe.

## Verification

```bash
npm test
npx tsc --noEmit
npm run build
```

## Deployment

The production application runs on Vercel. Add the environment variables from `.env.example`, set `NEXT_PUBLIC_SITE_URL` to the production origin, and configure the corresponding Supabase authentication URLs. [`vercel.json`](./vercel.json) schedules the protected TxLINE ingestion endpoint every five minutes.

## Security notes

- All provider tokens and service-role credentials remain server-only.
- Row Level Security protects user-owned data.
- Cron and manual ingestion endpoints require shared-secret authorization.
- Trade creation revalidates authentication, market availability, and quote freshness server-side.
- Generated wallet challenges expire and cannot be reused indefinitely.
- `.env*`, OAuth credential files, deployment state, build output, logs, and generated videos are ignored by Git.

## Disclaimer

WorldCup Capital is a hackathon market-intelligence and paper-trading product. It does not custody funds, execute real-money securities trades, or provide financial advice.

## License

Copyright © 2026 WorldCup Capital. All rights reserved.
