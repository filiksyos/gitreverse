create schema if not exists vidreverse_private;
revoke all on schema vidreverse_private from public, anon, authenticated;
grant usage on schema vidreverse_private to anon;

create table vidreverse_private.settings (
  id boolean primary key default true check (id),
  token_sha256 text not null check (length(token_sha256) = 64)
);

create table vidreverse_private.cache (
  shortcode text primary key check (shortcode ~ '^[A-Za-z0-9_-]{5,32}$'),
  prompt text check (length(prompt) between 1 and 24000),
  lease uuid,
  expires_at timestamptz not null,
  check ((prompt is null) <> (lease is null))
);

create table vidreverse_private.usage (
  day date not null,
  visitor text not null,
  attempts integer not null check (attempts > 0),
  primary key (day, visitor)
);

alter table vidreverse_private.settings enable row level security;
alter table vidreverse_private.cache enable row level security;
alter table vidreverse_private.usage enable row level security;

create function vidreverse_private.cache_request(
  p_token text,
  p_shortcode text,
  p_visitor text default null,
  p_lease uuid default null,
  p_prompt text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  saved vidreverse_private.cache%rowtype;
  today date := (now() at time zone 'UTC')::date;
  new_lease uuid;
begin
  if p_token is null or not exists (
    select 1 from vidreverse_private.settings
    where token_sha256 = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  ) then
    raise insufficient_privilege;
  end if;

  if p_lease is not null then
    if p_prompt is null then
      delete from vidreverse_private.cache where shortcode = p_shortcode and lease = p_lease;
    else
      update vidreverse_private.cache
      set prompt = p_prompt, lease = null, expires_at = now() + interval '30 days'
      where shortcode = p_shortcode and lease = p_lease;
    end if;
    return jsonb_build_object('state', 'done');
  end if;

  select * into saved from vidreverse_private.cache
  where shortcode = p_shortcode and expires_at > now();
  if found then
    if saved.prompt is not null then
      return jsonb_build_object('state', 'hit', 'prompt', saved.prompt);
    end if;
    return jsonb_build_object('state', 'pending');
  end if;

  -- Serialize just admission so concurrent misses respect both quotas.
  perform pg_advisory_xact_lock(2360798257204524514);
  select * into saved from vidreverse_private.cache
  where shortcode = p_shortcode and expires_at > now();
  if found then
    if saved.prompt is not null then
      return jsonb_build_object('state', 'hit', 'prompt', saved.prompt);
    end if;
    return jsonb_build_object('state', 'pending');
  end if;

  if p_visitor is null or p_visitor !~ '^[a-f0-9]{64}$' then
    raise invalid_parameter_value;
  end if;
  if exists (
    select 1 from vidreverse_private.usage
    where day = today and (
      (visitor = p_visitor and attempts >= 8) or (visitor = '*' and attempts >= 80)
    )
  ) then
    return jsonb_build_object('state', 'limited');
  end if;

  insert into vidreverse_private.usage (day, visitor, attempts)
  values (today, '*', 1), (today, p_visitor, 1)
  on conflict (day, visitor) do update
  set attempts = vidreverse_private.usage.attempts + 1;

  delete from vidreverse_private.usage where day < today - 2;

  new_lease := gen_random_uuid();
  insert into vidreverse_private.cache (shortcode, lease, expires_at)
  values (p_shortcode, new_lease, now() + interval '4 minutes')
  on conflict (shortcode) do update
  set prompt = null, lease = excluded.lease, expires_at = excluded.expires_at;

  return jsonb_build_object('state', 'claimed', 'lease', new_lease);
end;
$$;

revoke all on function vidreverse_private.cache_request(text, text, text, uuid, text) from public, anon, authenticated;
grant execute on function vidreverse_private.cache_request(text, text, text, uuid, text) to anon;

create function public.vidreverse_cache_request(
  p_token text,
  p_shortcode text,
  p_visitor text default null,
  p_lease uuid default null,
  p_prompt text default null
) returns jsonb
language sql security invoker set search_path = ''
as $$
  select vidreverse_private.cache_request(p_token, p_shortcode, p_visitor, p_lease, p_prompt);
$$;
revoke all on function public.vidreverse_cache_request(text, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.vidreverse_cache_request(text, text, text, uuid, text) to anon;
