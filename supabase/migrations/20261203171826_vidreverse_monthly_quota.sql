create or replace function vidreverse_private.cache_request(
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

  if (
    select coalesce(sum(attempts), 0) from vidreverse_private.usage
    where day >= date_trunc('month', today::timestamp)::date and visitor = '*'
  ) >= 100 then
    return jsonb_build_object('state', 'monthly_limit');
  end if;

  insert into vidreverse_private.usage (day, visitor, attempts)
  values (today, '*', 1), (today, p_visitor, 1)
  on conflict (day, visitor) do update
  set attempts = vidreverse_private.usage.attempts + 1;

  delete from vidreverse_private.usage
  where (visitor <> '*' and day < today - 2)
     or (visitor = '*' and day < date_trunc('month', today::timestamp)::date);

  new_lease := gen_random_uuid();
  insert into vidreverse_private.cache (shortcode, lease, expires_at)
  values (p_shortcode, new_lease, now() + interval '4 minutes')
  on conflict (shortcode) do update
  set prompt = null, lease = excluded.lease, expires_at = excluded.expires_at;

  return jsonb_build_object('state', 'claimed', 'lease', new_lease);
end;
$$;
