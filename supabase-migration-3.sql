-- TiltSphere anonymous usage stats. Paste this whole file into Supabase > SQL Editor > Run.
-- Safe to run more than once.

create table if not exists public.events (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  aid        text not null,
  ver        text not null default '',
  name       text not null,
  level      integer not null default 0,
  mode       text not null default '',
  value      integer not null default 0
);
create index if not exists events_aid_time on public.events (aid, created_at);
create index if not exists events_name_time on public.events (name, created_at);

-- Nobody can read or write this table with the public key.
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;

-- The only way in: a batch of up to 50 events, with a fixed list of allowed names and a daily cap per player.
create or replace function public.log_events(p_aid text, p_ver text, p_events jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare e jsonb; n int := 0;
begin
  if char_length(p_aid) not between 8 and 64 or jsonb_typeof(p_events) <> 'array' then return; end if;
  if (select count(*) from public.events where aid = p_aid and created_at > now() - interval '1 day') > 600 then return; end if;
  for e in select * from jsonb_array_elements(p_events) loop
    exit when n >= 50;
    n := n + 1;
    if (e->>'n') in ('first_open','session_start','level_start','level_complete','level_fail','time_up','game_over','background','mode_start','share','board_open','skin_equip') then
      insert into public.events (aid, ver, name, level, mode, value)
      values (p_aid, left(coalesce(p_ver, ''), 8), e->>'n',
              greatest(0, least(999, coalesce((e->>'l')::int, 0))),
              left(coalesce(e->>'m', ''), 12),
              greatest(-99999, least(9999999, coalesce((e->>'v')::int, 0))));
    end if;
  end loop;
end;
$$;
grant execute on function public.log_events(text, text, jsonb) to anon;

-- ---------- Views for you (open them in Table Editor; players cannot see them) ----------

-- Players and sessions per day
create or replace view public.stats_daily as
select (created_at at time zone 'utc')::date as day,
       count(distinct aid) as players,
       count(*) filter (where name in ('first_open','session_start')) as sessions,
       count(*) filter (where name = 'first_open') as new_players
from public.events group by 1 order by 1 desc;

-- Campaign levels: how many tries, how many clears, how many fails
create or replace view public.stats_levels as
select level,
       count(*) filter (where name = 'level_start')    as tries,
       count(*) filter (where name = 'level_complete') as clears,
       count(*) filter (where name in ('level_fail','time_up')) as fails,
       round(100.0 * count(*) filter (where name = 'level_complete') / nullif(count(*) filter (where name = 'level_start'), 0)) as clear_pct,
       round(avg(value) filter (where name = 'level_complete')::numeric, 1) as avg_clear_seconds,
       count(distinct aid) as players
from public.events where mode = 'normal' and level > 0 group by level order by level;

-- Where players leave: last level they were on when the app went to the background mid-game
create or replace view public.stats_leave_levels as
select level, count(*) as times, count(distinct aid) as players
from public.events where name = 'background' and mode = 'normal' and level > 0 group by level order by times desc;

-- Do new players come back? Share of each day's new players who return the next day and within a week
create or replace view public.stats_retention as
with firsts as (select aid, min((created_at at time zone 'utc')::date) as d0 from public.events group by aid),
     active as (select distinct aid, (created_at at time zone 'utc')::date as d from public.events)
select f.d0 as first_day,
       count(*) as new_players,
       count(*) filter (where exists (select 1 from active a where a.aid = f.aid and a.d = f.d0 + 1)) as back_next_day,
       count(*) filter (where exists (select 1 from active a where a.aid = f.aid and a.d between f.d0 + 1 and f.d0 + 7)) as back_within_week
from firsts f group by f.d0 order by f.d0 desc;

-- What players use
create or replace view public.stats_features as
select name, mode, count(*) as times, count(distinct aid) as players
from public.events where name in ('mode_start','share','board_open','skin_equip') group by name, mode order by times desc;

revoke all on public.stats_daily, public.stats_levels, public.stats_leave_levels, public.stats_retention, public.stats_features from anon, authenticated;
