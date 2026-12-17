-- Safety lockdown: the preceding schema is an unverified design, not an active service.
-- Do not grant access until safeguarding, institutional isolation, independent routing,
-- moderation, demo isolation and authenticated RLS tests have been independently verified.
revoke select, insert, update, delete on public.stories from authenticated, anon;
revoke execute on function public.submit_report(text, text), public.my_assigned_cases(),
  public.my_report_updates(), public.update_case(uuid, text, text),
  public.moderate_story(uuid, text) from public, anon, authenticated;
