begin;
alter table public.email_subscribers
  add column mail_sent_at timestamptz,
  add column mail_attempts int not null default 0;

-- Check eligibility and claim the lease in one row update.
create or replace function festival_mail.issue(p_id uuid)
returns table(recipient text, locale text, confirmation text, cancellation text)
language plpgsql security definer set search_path = pg_catalog as $$
begin
  confirmation := gen_random_uuid()::text || gen_random_uuid()::text;
  cancellation := gen_random_uuid()::text || gen_random_uuid()::text;
  update public.email_subscribers s set
    confirm_token_hash = sha256(convert_to(confirmation,'UTF8')),
    unsub_token_hash = sha256(convert_to(cancellation,'UTF8')),
    mail_attempts = case
      when s.issued_at is null or s.issued_at < s.requested_at then 1
      else s.mail_attempts + 1 end,
    issued_at = clock_timestamp()
  where s.id = p_id and s.status = 'pending'
    and s.mail_attempts < 5
    and (s.mail_sent_at is null or s.mail_sent_at < s.requested_at)
    and (s.issued_at is null or s.issued_at < s.requested_at
         or s.issued_at < clock_timestamp() - interval '2 minutes')
  returning s.email,s.lang into recipient,locale;
  if found then return next; end if;
end;
$$;
revoke all on function festival_mail.issue(uuid) from public, anon, authenticated, service_role;
grant execute on function festival_mail.issue(uuid) to service_role;

create function festival_mail.mark_sent(p_id uuid)
returns void language sql security definer set search_path = pg_catalog as $$
  update public.email_subscribers
  set mail_sent_at = clock_timestamp()
  where id = p_id and status = 'pending';
$$;

create function festival_mail.pending_ids()
returns table(id uuid) language sql security definer set search_path = pg_catalog as $$
  select s.id from public.email_subscribers s
  where s.status = 'pending'
    and s.mail_attempts < 5
    and (s.mail_sent_at is null or s.mail_sent_at < s.requested_at)
    and (s.issued_at is null or s.issued_at < s.requested_at
         or s.issued_at < clock_timestamp() - interval '2 minutes')
    and s.requested_at >= clock_timestamp() - interval '24 hours'
  order by s.requested_at, s.id
  limit 20;
$$;

revoke all on function festival_mail.mark_sent(uuid), festival_mail.pending_ids()
  from public, anon, authenticated, service_role;
grant execute on function festival_mail.mark_sent(uuid), festival_mail.pending_ids()
  to service_role;
commit;
