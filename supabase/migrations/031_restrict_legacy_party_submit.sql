-- Protect databases that already ran the original 025 without changing any rows.
begin;

revoke all on function public.submit_simple_party(jsonb) from public, anon, authenticated;
alter function public.submit_simple_party(jsonb) set schema party_review;
alter function party_review.submit_simple_party(jsonb) rename to insert_legacy_simple_party;

create function public.submit_simple_party(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform party_review.require_admin();
  return party_review.insert_legacy_simple_party(payload);
end;
$$;

comment on function public.submit_simple_party(jsonb) is
  'Administrator-only registration for the legacy simple party directory.';
revoke all on function public.submit_simple_party(jsonb) from public, anon, authenticated;
grant execute on function public.submit_simple_party(jsonb) to authenticated;

commit;
