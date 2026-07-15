create table if not exists public.wallet_challenges(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,nonce text not null unique,message text not null,expires_at timestamptz not null,used_at timestamptz,created_at timestamptz not null default now());
create index if not exists wallet_challenges_user_idx on public.wallet_challenges(user_id,created_at desc);
alter table public.wallet_challenges enable row level security;
revoke all on public.wallet_challenges from anon,authenticated;
