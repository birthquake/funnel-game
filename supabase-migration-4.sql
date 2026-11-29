-- TiltSphere step 4: cloud save with a transfer code.
-- Paste into Supabase > SQL Editor > New query, then Run. Safe to run twice.

create table if not exists public.cloud_saves (
  code_hash  text primary key,            -- the transfer code is never stored, only its fingerprint
  data       jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.cloud_log (
  id bigserial primary key,
  ip text,
  action text not null,                   -- 'save', 'load_ok', 'load_fail'
  at timestamptz not null default now()
);
create index if not exists cloud_log_ip_at on public.cloud_log (ip, action, at);

alter table public.cloud_saves enable row level security;
alter table public.cloud_log   enable row level security;
revoke all on public.cloud_saves from anon, authenticated;
revoke all on public.cloud_log   from anon, authenticated;

create or replace function public.cloud_ip() returns text
language sql stable as $$
  select coalesce(nullif(trim(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1)), ''), 'unknown')
$$;

create or replace function public.save_progress(p_code text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_ip text := public.cloud_ip(); h text;
begin
  if p_code is null or p_code !~ '^[A-Z2-9]{10}$' then return jsonb_build_object('ok', false, 'error', 'bad_code'); end if;
  if p_data is null or length(p_data::text) > 100000 then return jsonb_build_object('ok', false, 'error', 'too_big'); end if;
  if (select count(*) from cloud_log where cloud_log.ip = v_ip and action = 'save' and at > now() - interval '1 hour') >= 60 then
    return jsonb_build_object('ok', false, 'error', 'slow_down');
  end if;
  h := encode(sha256(convert_to(p_code, 'utf8')), 'hex');
  insert into cloud_saves (code_hash, data, updated_at) values (h, p_data, now())
    on conflict (code_hash) do update set data = excluded.data, updated_at = now();
  insert into cloud_log (ip, action) values (v_ip, 'save');
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.load_progress(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_ip text := public.cloud_ip(); h text; d jsonb; u timestamptz;
begin
  if p_code is null or p_code !~ '^[A-Z2-9]{10}$' then return jsonb_build_object('ok', false, 'error', 'bad_code'); end if;
  if (select count(*) from cloud_log where cloud_log.ip = v_ip and action = 'load_fail' and at > now() - interval '10 minutes') >= 8 then
    return jsonb_build_object('ok', false, 'error', 'slow_down');
  end if;
  h := encode(sha256(convert_to(p_code, 'utf8')), 'hex');
  select data, updated_at into d, u from cloud_saves where code_hash = h;
  if d is null then
    insert into cloud_log (ip, action) values (v_ip, 'load_fail');
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true, 'data', d, 'updated_at', u);
end $$;

grant execute on function public.save_progress(text, jsonb) to anon, authenticated;
grant execute on function public.load_progress(text) to anon, authenticated;
