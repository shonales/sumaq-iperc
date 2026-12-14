begin;
create table public.people (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check (username ~ '^[a-z0-9._-]{3,30}$'),
 name text not null check(length(name) between 2 and 80),
 role text not null check (role in ('worker','supervisor','admin')),
 active boolean not null default true
);
create table public.assessments (
 id uuid primary key default gen_random_uuid(),
 code int generated always as identity unique,
 author uuid not null references public.people(id),
 status text not null check(status in ('review','active','returned','closed')),
 data jsonb not null,
 history jsonb not null,
 revision integer not null,
 updated timestamptz not null default now()
);
create index assessments_author_idx on public.assessments(author);
create index assessments_updated_idx on public.assessments(updated desc);
alter table public.people enable row level security;
alter table public.assessments enable row level security;
revoke all on public.people, public.assessments from anon, authenticated;
grant select on public.people, public.assessments to authenticated;
grant all on public.people, public.assessments to service_role;
grant usage,select on sequence public.assessments_code_seq to service_role;
create schema if not exists internal;
revoke all on schema internal from public;
grant usage on schema internal to authenticated;
create function internal.current_role_name() returns text language sql stable security definer
set search_path='' as $$select role from public.people where id=(select auth.uid()) and active$$;
revoke all on function internal.current_role_name() from public,anon;
grant execute on function internal.current_role_name() to authenticated;
create policy member_profile on public.people for select to authenticated
 using(id=(select auth.uid()) or (select internal.current_role_name()) in ('admin','supervisor'));
create policy member_matrix on public.assessments for select to authenticated
 using((select internal.current_role_name()) in ('admin','supervisor') or
 ((select internal.current_role_name())='worker' and author=(select auth.uid())));
commit;
