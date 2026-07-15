create type public.alert_direction as enum('above','below');
create table public.market_alerts(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,nation_code text not null references public.nations(code),direction public.alert_direction not null,target_price numeric(14,4) not null check(target_price>0),active boolean not null default true,triggered_at timestamptz,created_at timestamptz not null default now());
create index market_alerts_active_idx on public.market_alerts(nation_code,active) where active;
alter table public.market_alerts enable row level security;
create policy "alerts readable by owner" on public.market_alerts for select to authenticated using((select auth.uid())=user_id);
create policy "alerts creatable by owner" on public.market_alerts for insert to authenticated with check((select auth.uid())=user_id);
create policy "alerts removable by owner" on public.market_alerts for delete to authenticated using((select auth.uid())=user_id);
create or replace function public.evaluate_market_alerts(p_nation_code text,p_price numeric)returns integer language plpgsql security definer set search_path='' as $$declare n integer;begin update public.market_alerts set active=false,triggered_at=now() where nation_code=upper(p_nation_code) and active and ((direction='above' and p_price>=target_price)or(direction='below' and p_price<=target_price));get diagnostics n=row_count;return n;end;$$;
revoke all on function public.evaluate_market_alerts(text,numeric)from public,anon,authenticated;
