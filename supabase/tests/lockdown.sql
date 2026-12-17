-- Run only in an isolated local Supabase after all migrations. Rollback leaves no changes.
begin;
set local role authenticated;
do $$
begin
  if has_table_privilege(current_user, 'public.stories', 'INSERT')
     or has_any_column_privilege(current_user, 'public.stories', 'SELECT') then
    raise exception 'Sensitive story access must remain disabled';
  end if;
  if has_function_privilege(current_user, 'public.submit_report(text,text)', 'EXECUTE')
     or has_function_privilege(current_user, 'public.my_assigned_cases()', 'EXECUTE')
     or has_function_privilege(current_user, 'public.my_report_updates()', 'EXECUTE')
     or has_function_privilege(current_user, 'public.update_case(uuid,text,text)', 'EXECUTE')
     or has_function_privilege(current_user, 'public.moderate_story(uuid,text)', 'EXECUTE') then
    raise exception 'Sensitive functions must remain disabled';
  end if;
end $$;
rollback;
