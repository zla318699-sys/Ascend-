-- Two roles, on purpose.
--   ascend_owner  owns the tables and runs migrations and backups.
--   ascend_app    serves requests. Row level security applies to it.
-- Passwords come from psql variables:
--   psql -v owner_password=... -v app_password=... -v database=ascend -f infra/roles.sql
\set ON_ERROR_STOP on
select format('create role ascend_owner login password %L nosuperuser nobypassrls', :'owner_password')
where not exists (select from pg_roles where rolname = 'ascend_owner') \gexec
select format('create role ascend_app login password %L nosuperuser nobypassrls', :'app_password')
where not exists (select from pg_roles where rolname = 'ascend_app') \gexec
select format('create database %I owner ascend_owner encoding ''UTF8'' template template0', :'database')
where not exists (select from pg_database where datname = :'database') \gexec
\connect :database
create extension if not exists vector;
create extension if not exists pg_trgm;
create extension if not exists citext;
