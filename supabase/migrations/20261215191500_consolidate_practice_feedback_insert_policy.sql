drop policy if exists "Reviewers create practice feedback" on public.practice_feedback;
create policy "Authorized AI and reviewer feedback creation"
on public.practice_feedback
for insert
to authenticated
with check (
  (select private.has_any_role(array['SUPER_ADMIN','ADMIN','REVIEWER']))
  or (
    user_id = (select auth.uid())
    and grading_type = 'AI'
    and status = 'SUGGESTED'
    and exists (
      select 1
      from public.practice_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
        and a.status = 'submitted'
    )
  )
);
