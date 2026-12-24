-- What ASCEND needs at Supabase. `python -m ascend.ops.cloud prepare` fills in the {{...}} and puts the tables in the middle.
-- Run it in the SQL editor of a new, empty project. After an update of ASCEND, `ascend.ops.cloud update` writes the tables alone.
-- It holds no secret: the password and the key of the file store appear only as one-way values.

-- 1. Extensions, in the place that Supabase keeps for them.
create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists citext with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- 2. The role that serves requests. It owns nothing, and row level security applies to it.
do $$ begin
  if not exists (select from pg_roles where rolname = 'ascend_app') then
    create role ascend_app nosuperuser nobypassrls;
  end if;
end $$;
alter role ascend_app login password '{{password_verifier}}';
alter role ascend_app set search_path = public, extensions;
grant usage on schema extensions to ascend_app;

-- 3. The tables.
{{tables}}

-- 4. Nothing for Supabase's public API. ASCEND talks to the database itself, so neither a visitor with the public key,
--    nor the secret key, has any business in these tables.
revoke all on all tables in schema public from anon, authenticated, service_role;
revoke all on all sequences in schema public from anon, authenticated, service_role;
revoke all on all functions in schema public from public, anon, authenticated, service_role;
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;

-- 5. Learners' files: a private bucket that opens for one key, and for nothing else.
insert into storage.buckets (id, name, public, file_size_limit)
values ('ascend', 'ascend', false, 8388608)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;
drop policy if exists "ascend server" on storage.objects;
create policy "ascend server" on storage.objects for all to anon
  using (bucket_id = 'ascend' and encode(sha256(convert_to(nullif(current_setting('request.headers', true), '')::json ->> 'x-ascend-key', 'UTF8')), 'hex') = '{{bucket_key_hash}}')
  with check (bucket_id = 'ascend' and encode(sha256(convert_to(nullif(current_setting('request.headers', true), '')::json ->> 'x-ascend-key', 'UTF8')), 'hex') = '{{bucket_key_hash}}');

-- 6. Waking the server. It sleeps between requests, so the database knocks when a job is due.
create schema if not exists ascend_private;
revoke all on schema ascend_private from public;

create or replace function ascend_private.knock() returns void
language sql security definer set search_path = '' as $$
  -- The request stays open while the work is done, for as long as one may last there.
  select net.http_post(url := '{{app_url}}/api/v1/system/work', body := '{}'::jsonb, timeout_milliseconds := 290000);
$$;

create or replace function ascend_private.knock_for_a_job() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform ascend_private.knock();
  return null;
end $$;

-- clock_timestamp(), because now() is when the transaction began, and one that puts a large file together lasts seconds.
drop trigger if exists knock on public.jobs;
create trigger knock after insert or update of status, run_after on public.jobs
  for each row when (new.status = 'queued' and new.run_after <= clock_timestamp() + interval '2 seconds')
  execute function ascend_private.knock_for_a_job();

-- Every minute, for jobs that had to wait or whose server was stopped. Four times a day, for reminders and tidying up,
-- and not more often: Vercel counts a server for as long as it is awake, which is five minutes after the last request.
select cron.schedule('ascend-jobs', '* * * * *',
  $$ select ascend_private.knock() where exists (select from public.jobs where status in ('queued', 'running') and run_after <= now()) $$);
select cron.schedule('ascend-duties', '7 */6 * * *', $$ select ascend_private.knock() $$);
select cron.schedule('ascend-tidy', '17 3 * * *',
  $$ delete from cron.job_run_details where end_time < now() - interval '2 days' $$);
