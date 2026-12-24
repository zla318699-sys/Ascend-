-- What Supabase does for a real project behind the scenes: service passwords, and a database for the pooler itself.
alter user authenticator with password 'lab';
alter user pgbouncer with password 'lab';
alter user supabase_auth_admin with password 'lab';
alter user supabase_storage_admin with password 'lab';
create database _supabase with owner supabase_admin;
\connect _supabase
create schema if not exists _supavisor;
alter schema _supavisor owner to supabase_admin;
\connect postgres
