# Supabase setup

1. Create a Supabase project and copy `.env.example` to `.env.local`.
2. Add the project URL and **publishable** key. Never use the service-role key in browser variables.
3. In the SQL editor, run `migrations/202607150001_initial_schema.sql` (or use `supabase db push`).
4. Under Authentication → Providers, enable Google and add its OAuth credentials.
5. Under Authentication → URL Configuration, set the site URL and allow `/auth/callback` for each environment.
6. Under Authentication → Providers, enable Anonymous Sign-Ins for guest mode. Add CAPTCHA before public launch.

Local callback: `http://localhost:3000/auth/callback`

The migration enables RLS on every public table. Browser clients can read public market data and access only the authenticated user's portfolio data. Market writes, balances, holdings, fills, and transactions have no browser-write policy and must be mutated by trusted server-side functions introduced with the trading engine.
