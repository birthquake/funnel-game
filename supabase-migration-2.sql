-- TiltSphere leaderboard safety upgrade. Paste this whole file into Supabase > SQL Editor > Run.
-- (Run supabase-setup.sql first if you have not already.) Safe to run more than once.

alter table public.daily_scores add column if not exists hidden boolean not null default false;

create table if not exists public.banned_players (player_id text primary key, created_at timestamptz not null default now());
create table if not exists public.nick_reports (
  target text not null, reporter text not null, created_at timestamptz not null default now(),
  primary key (target, reporter)
);
-- No policies on these two: the public key cannot read or write them directly.
alter table public.banned_players enable row level security;
alter table public.nick_reports   enable row level security;

drop policy if exists "read board" on public.daily_scores;
create policy "read board" on public.daily_scores for select using (not hidden);

create or replace function public.submit_daily(p_day text, p_player text, p_nick text, p_score integer, p_level integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare norm text;
begin
  if p_day not in (to_char(now() at time zone 'utc' - interval '1 day', 'YYYY-MM-DD'),
                   to_char(now() at time zone 'utc', 'YYYY-MM-DD'),
                   to_char(now() at time zone 'utc' + interval '1 day', 'YYYY-MM-DD')) then
    raise exception 'bad day';
  end if;
  if char_length(p_player) not between 1 and 64 then raise exception 'bad player'; end if;

  -- nickname rules: blocks common profanity and look-alike spellings
  norm := regexp_replace(translate(lower(p_nick), '0134 57@$!', 'oieastasi'), '[^a-z]', '', 'g');
  norm := regexp_replace(norm, 'scunthorpe|penistone', '', 'g');   -- place names that contain a blocked word
  if norm ~ '(fuck|shit|bitch|cunt|whore|slut|bastard|nigg|fagg|retard|rapist|nazi|hitler|kkk|porn|penis|vagina|dildo|blowjob|jizz|twat|wank|asshole|dickhead|pussy)' then
    raise exception 'bad nickname';
  end if;

  -- slow down repeat posts from the same player
  if exists (select 1 from public.daily_scores where day = p_day and player_id = p_player and updated_at > now() - interval '2 seconds') then
    return;
  end if;

  insert into public.daily_scores (day, player_id, nickname, score, level, hidden)
  values (p_day, p_player, left(trim(p_nick), 12), p_score, p_level, exists (select 1 from public.banned_players where player_id = p_player))
  on conflict (day, player_id) do update
    set score = greatest(public.daily_scores.score, excluded.score),
        level = case when excluded.score > public.daily_scores.score then excluded.level else public.daily_scores.level end,
        nickname = excluded.nickname,
        updated_at = now();
end;
$$;

-- Three different players reporting a nickname hides that player everywhere.
create or replace function public.report_player(p_target text, p_reporter text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if char_length(p_target) not between 1 and 64 or char_length(p_reporter) not between 1 and 64 or p_target = p_reporter then return; end if;
  insert into public.nick_reports (target, reporter) values (p_target, p_reporter) on conflict do nothing;
  if (select count(*) from public.nick_reports where target = p_target) >= 3 then
    insert into public.banned_players (player_id) values (p_target) on conflict do nothing;
    update public.daily_scores set hidden = true where player_id = p_target;
  end if;
end;
$$;

grant execute on function public.submit_daily(text, text, text, integer, integer) to anon;
grant execute on function public.report_player(text, text) to anon;

-- To remove someone yourself: Table Editor > daily_scores > set "hidden" to true on their row (or delete it).
