-- Trusted operators provision government access; independent case routing is not a government role.
create table private.government_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table private.government_memberships enable row level security;
revoke all on private.government_memberships from public, anon, authenticated;

-- Only the caller's current roles are returned. This grants no access to case data.
create function public.my_experience_roles() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(role order by role), array[]::text[]) from (
    select case
      when p.grade between 1 and 6 then 'student_sd'
      when p.grade between 7 and 9 then 'student_smp'
      when p.grade between 10 and 12 then 'student_sma'
    end as role
    from private.student_profiles p
    join private.memberships m on m.user_id = p.user_id and m.role = 'student'
    where p.user_id = (select auth.uid()) and p.grade between 1 and 12
    union all
    select 'school' from private.memberships m
    where m.user_id = (select auth.uid()) and m.role = 'school'
    union all
    select 'government' from private.government_memberships g
    where g.user_id = (select auth.uid())
  ) roles
$$;
revoke all on function public.my_experience_roles() from public, anon, authenticated;
grant execute on function public.my_experience_roles() to authenticated;
