alter table public.ai_usage_events drop constraint if exists ai_usage_events_purpose_check;
alter table public.ai_usage_events add constraint ai_usage_events_purpose_check
  check (purpose in ('tutor','hint','review','solution','similarity','grade'));

create policy "Students create their own AI suggested feedback"
on public.practice_feedback
for insert
to authenticated
with check (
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
);
