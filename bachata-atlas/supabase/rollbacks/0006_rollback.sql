begin;
drop function festival_mail.pending_ids();
drop function festival_mail.mark_sent(uuid);

create or replace function festival_mail.issue(p_id uuid)
returns table(recipient text, locale text, confirmation text, cancellation text)
language plpgsql security definer set search_path = pg_catalog as $$
begin
  confirmation := gen_random_uuid()::text || gen_random_uuid()::text;
  cancellation := gen_random_uuid()::text || gen_random_uuid()::text;
  update public.email_subscribers s set
    confirm_token_hash = sha256(convert_to(confirmation,'UTF8')),
    unsub_token_hash = sha256(convert_to(cancellation,'UTF8')),
    issued_at = clock_timestamp()
  where s.id = p_id and s.status = 'pending'
    and (s.issued_at is null or s.issued_at < s.requested_at)
  returning s.email,s.lang into recipient,locale;
  if found then return next; end if;
end;
$$;
revoke all on function festival_mail.issue(uuid) from public, anon, authenticated, service_role;
grant execute on function festival_mail.issue(uuid) to service_role;

alter table public.email_subscribers
  drop column mail_sent_at,
  drop column mail_attempts;
commit;
