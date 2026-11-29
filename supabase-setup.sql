-- TiltSphere daily leaderboard: paste this whole file into Supabase > SQL Editor > Run.

create table if not exists public.daily_scores (
  day        text        not null,
  player_id  text        not null,
  nickname   text        not null check (char_length(nickname) between 2 and 12),
  score      integer     not null check (score between 0 and 2000000),
  level      integer     not null check (level between 1 and 250),
  updated_at timestamptz not null default now(),
  primary key (day, player_id)
);

create index if not exists daily_scores_day_score on public.daily_scores (day, score desc);

-- Everyone may read the board. Nobody may write to the table directly.
alter table public.daily_scores enable row level security;
drop policy if exists "read board" on public.daily_scores;
create policy "read board" on public.daily_scores for select using (true);
revoke insert, update, delete on public.daily_scores from anon, authenticated;

-- The only way to post a score: keeps each player's best score for the day, today only.
create or replace function public.submit_daily(p_day text, p_player text, p_nick text, p_score integer, p_level integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_day not in (to_char(now() at time zone 'utc' - interval '1 day', 'YYYY-MM-DD'),
                   to_char(now() at time zone 'utc', 'YYYY-MM-DD'),
                   to_char(now() at time zone 'utc' + interval '1 day', 'YYYY-MM-DD')) then
    raise exception 'bad day';
  end if;
  if char_length(p_player) not between 1 and 64 then raise exception 'bad player'; end if;
  insert into public.daily_scores (day, player_id, nickname, score, level)
  values (p_day, p_player, left(trim(p_nick), 12), p_score, p_level)
  on conflict (day, player_id) do update
    set score = greatest(public.daily_scores.score, excluded.score),
        level = case when excluded.score > public.daily_scores.score then excluded.level else public.daily_scores.level end,
        nickname = excluded.nickname,
        updated_at = now();
end;
$$;

grant execute on function public.submit_daily(text, text, text, integer, integer) to anon;
