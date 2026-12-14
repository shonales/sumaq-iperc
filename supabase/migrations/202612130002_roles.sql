begin;
alter table public.people drop constraint people_role_check;
alter table public.people add constraint people_role_check check (role in ('worker','reader','supervisor','admin'));
alter table public.people add column area text check(length(area) between 2 and 110);
alter table public.people add column must_change boolean not null default false;
alter table public.people add column session_after timestamptz;
alter table public.assessments add column reference text unique;
create index matrix_area on public.assessments ((data ->> 'area'));
create or replace function internal.allowed_scope() returns text language sql stable security definer
set search_path='' as $$
 select case when p.role='admin' then '*' else p.area end
 from public.people p join auth.sessions s on s.user_id=p.id
 where p.id=auth.uid() and s.id=(auth.jwt()->>'session_id')::uuid
 and p.active and not p.must_change and (p.session_after is null or s.created_at>=p.session_after)
$$;
create or replace function internal.session_valid() returns boolean language sql stable security definer
set search_path='' as $$
 select exists(select 1 from public.people p join auth.sessions s on s.user_id=p.id
 where p.id=auth.uid() and s.id=(auth.jwt()->>'session_id')::uuid and p.active
 and (p.session_after is null or s.created_at>=p.session_after))
$$;
revoke all on function internal.allowed_scope(), internal.session_valid() from public,anon;
grant execute on function internal.allowed_scope(), internal.session_valid() to authenticated;
drop policy member_profile on public.people;
drop policy member_matrix on public.assessments;
drop function internal.current_role_name();
create policy member_profile on public.people for select to authenticated
 using ((id=(select auth.uid()) and (select internal.session_valid())) or (select internal.allowed_scope())='*');
create policy member_matrix on public.assessments for select to authenticated
 using ((select internal.allowed_scope())='*' or data->>'area'=(select internal.allowed_scope()));
alter table public.people add constraint valid_scope check ((role='admin' and area is null) or (role!='admin' and area is not null and area=btrim(area) and area<>'*'));
commit;
