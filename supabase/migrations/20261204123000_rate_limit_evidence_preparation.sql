alter table public.submission_rate_limits
  drop constraint submission_rate_limits_operation_check;

alter table public.submission_rate_limits
  add constraint submission_rate_limits_operation_check
  check (operation = any (array['submit'::text, 'track'::text, 'evidence_prepare'::text]));

create or replace function public.consume_report_rate_limit(
  p_operation text,
  p_fingerprint_hash text,
  p_window_start timestamp with time zone,
  p_max_requests integer
)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  current_count integer;
begin
  if p_operation not in ('submit', 'track', 'evidence_prepare')
     or p_max_requests < 1
     or length(p_fingerprint_hash) <> 64 then
    return false;
  end if;

  insert into public.submission_rate_limits(operation, fingerprint_hash, window_start, request_count)
  values (p_operation, p_fingerprint_hash, p_window_start, 1)
  on conflict (operation, fingerprint_hash, window_start)
  do update set request_count = public.submission_rate_limits.request_count + 1
  returning request_count into current_count;

  return current_count <= p_max_requests;
end;
$function$;

-- This SECURITY DEFINER function is called only by trusted Edge Functions using service_role.
-- Prevent anonymous/authenticated callers from consuming another user's rate-limit quota.
revoke all on function public.consume_report_rate_limit(text, text, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.consume_report_rate_limit(text, text, timestamptz, integer) to service_role;
