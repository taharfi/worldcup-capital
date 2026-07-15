create extension if not exists pgcrypto;

create type public.order_side as enum ('buy','sell');
create type public.order_status as enum ('pending','filled','cancelled','rejected');
create type public.order_kind as enum ('market','limit');
create type public.market_event_type as enum ('goal','card','injury','odds','stage','confidence');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text,
  wallet_address text unique,
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.nations (
  code text primary key check (code ~ '^[A-Z]{3}$'), name text not null unique, flag text not null,
  base_price numeric(14,4) not null check(base_price > 0), circulating_shares bigint not null check(circulating_shares > 0), active boolean not null default true, created_at timestamptz not null default now()
);
create table public.market_snapshots (
  id bigint generated always as identity primary key, nation_code text not null references public.nations(code),
  price numeric(14,4) not null check(price > 0), previous_price numeric(14,4) not null check(previous_price > 0),
  change_percent numeric(10,4) not null, market_cap numeric(22,2) not null, volume numeric(22,2) not null default 0,
  volatility numeric(8,4) not null, confidence numeric(5,2) not null check(confidence between 0 and 100),
  inputs jsonb not null, components jsonb not null, calculated_at timestamptz not null default now(), unique(nation_code,calculated_at)
);
create index market_snapshots_nation_time_idx on public.market_snapshots(nation_code,calculated_at desc);
create table public.market_events (
  id uuid primary key default gen_random_uuid(), nation_code text not null references public.nations(code), type public.market_event_type not null,
  label text not null, provider text not null, provider_event_id text, payload jsonb not null default '{}', occurred_at timestamptz not null, created_at timestamptz not null default now(), unique(provider,provider_event_id)
);
create table public.portfolios (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'World Cup Portfolio', cash_balance numeric(18,4) not null default 100000 check(cash_balance >= 0),
  currency text not null default 'USD', is_primary boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index one_primary_portfolio_per_user on public.portfolios(user_id) where is_primary;
create table public.holdings (
  portfolio_id uuid not null references public.portfolios(id) on delete cascade, nation_code text not null references public.nations(code),
  quantity numeric(18,6) not null check(quantity >= 0), average_cost numeric(14,4) not null check(average_cost >= 0), updated_at timestamptz not null default now(), primary key(portfolio_id,nation_code)
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  nation_code text not null references public.nations(code), side public.order_side not null, kind public.order_kind not null default 'market',
  status public.order_status not null default 'pending', quantity numeric(18,6) not null check(quantity > 0), limit_price numeric(14,4),
  filled_price numeric(14,4), rejection_reason text, created_at timestamptz not null default now(), filled_at timestamptz,
  check ((kind='market' and limit_price is null) or (kind='limit' and limit_price > 0))
);
create table public.transactions (
  id uuid primary key default gen_random_uuid(), portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  order_id uuid unique references public.orders(id), nation_code text not null references public.nations(code), side public.order_side not null,
  quantity numeric(18,6) not null check(quantity > 0), price numeric(14,4) not null check(price > 0), fee numeric(14,4) not null default 0,
  total numeric(18,4) not null, executed_at timestamptz not null default now()
);

alter table public.profiles enable row level security; alter table public.nations enable row level security;
alter table public.market_snapshots enable row level security; alter table public.market_events enable row level security;
alter table public.portfolios enable row level security; alter table public.holdings enable row level security;
alter table public.orders enable row level security; alter table public.transactions enable row level security;

create policy "markets are public" on public.nations for select to anon,authenticated using(true);
create policy "snapshots are public" on public.market_snapshots for select to anon,authenticated using(true);
create policy "events are public" on public.market_events for select to anon,authenticated using(true);
create policy "profiles readable by owner" on public.profiles for select to authenticated using((select auth.uid())=id);
create policy "profiles editable by owner" on public.profiles for update to authenticated using((select auth.uid())=id) with check((select auth.uid())=id);
create policy "portfolios readable by owner" on public.portfolios for select to authenticated using((select auth.uid())=user_id);
create policy "portfolios editable by owner" on public.portfolios for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "holdings readable by owner" on public.holdings for select to authenticated using(exists(select 1 from public.portfolios p where p.id=portfolio_id and p.user_id=(select auth.uid())));
create policy "orders readable by owner" on public.orders for select to authenticated using(exists(select 1 from public.portfolios p where p.id=portfolio_id and p.user_id=(select auth.uid())));
create policy "orders creatable by owner" on public.orders for insert to authenticated with check(
  status='pending' and filled_price is null and filled_at is null and rejection_reason is null and
  exists(select 1 from public.portfolios p where p.id=portfolio_id and p.user_id=(select auth.uid()))
);
create policy "transactions readable by owner" on public.transactions for select to authenticated using(exists(select 1 from public.portfolios p where p.id=portfolio_id and p.user_id=(select auth.uid())));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,display_name,avatar_url,is_anonymous) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','Guest Investor'),new.raw_user_meta_data->>'avatar_url',coalesce(new.is_anonymous,false));
  insert into public.portfolios(user_id) values(new.id);
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end; $$;
create trigger profiles_updated before update on public.profiles for each row execute procedure public.touch_updated_at();
create trigger portfolios_updated before update on public.portfolios for each row execute procedure public.touch_updated_at();

insert into public.nations(code,name,flag,base_price,circulating_shares) values
('MAR','Morocco','🇲🇦',70,94000000),('ESP','Spain','🇪🇸',84,109000000),('ARG','Argentina','🇦🇷',89,122000000),
('FRA','France','🇫🇷',90,118000000),('BRA','Brazil','🇧🇷',85,120000000),('ENG','England','🇬🇧',78,112000000)
on conflict(code) do update set name=excluded.name,flag=excluded.flag,base_price=excluded.base_price,circulating_shares=excluded.circulating_shares;
