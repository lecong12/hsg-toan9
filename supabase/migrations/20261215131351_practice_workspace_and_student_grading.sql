create table public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  mode text not null default 'practice' check (mode in ('practice')),
  status text not null default 'draft' check (status in ('draft','submitted','graded','reviewed')),
  answer_text text not null default '',
  answer_latex text not null default '',
  started_at timestamptz not null default now(),
  last_saved_at timestamptz not null default now(),
  submitted_at timestamptz,
  time_spent_seconds integer check (time_spent_seconds is null or time_spent_seconds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index practice_attempts_user_created_idx on public.practice_attempts(user_id, created_at desc);
create index practice_attempts_question_idx on public.practice_attempts(question_id, created_at desc);
alter table public.practice_attempts enable row level security;
grant select, insert, update on public.practice_attempts to authenticated;
create policy "Students read own practice attempts" on public.practice_attempts for select to authenticated
  using ((select auth.uid()) = user_id or (select private.has_any_role(array['SUPER_ADMIN','ADMIN','REVIEWER'])));
create policy "Students create own practice attempts" on public.practice_attempts for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'draft' and mode = 'practice');
create policy "Students update own draft attempts" on public.practice_attempts for update to authenticated
  using ((select auth.uid()) = user_id and status = 'draft')
  with check ((select auth.uid()) = user_id and status in ('draft','submitted'));

create or replace function private.guard_practice_attempt_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status <> 'draft' then raise exception 'Submitted practice attempts are immutable'; end if;
  if new.user_id <> old.user_id or new.question_id <> old.question_id
     or new.started_at <> old.started_at or new.mode <> old.mode then
    raise exception 'Practice attempt ownership and question are immutable';
  end if;
  if new.status not in ('draft','submitted') then raise exception 'Invalid student status transition'; end if;
  new.last_saved_at := now();
  new.updated_at := now();
  if new.status = 'submitted' then
    if length(btrim(coalesce(new.answer_text,''))) = 0 and length(btrim(coalesce(new.answer_latex,''))) = 0 then
      raise exception 'Cannot submit an empty solution';
    end if;
    new.submitted_at := now();
    new.time_spent_seconds := greatest(0, floor(extract(epoch from (now() - old.started_at)))::integer);
  end if;
  return new;
end;
$$;
create trigger practice_attempt_update_guard before update on public.practice_attempts
for each row execute function private.guard_practice_attempt_update();

create table public.practice_feedback (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.practice_attempts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  grading_type text not null check (grading_type in ('AI','TEACHER','AUTO')),
  status text not null default 'SUGGESTED' check (status in ('SUGGESTED','CONFIRMED','NEEDS_REVIEW')),
  score numeric(7,3) check (score is null or score >= 0),
  max_score numeric(7,3) check (max_score is null or max_score > 0),
  confidence numeric(5,4) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  feedback text not null default '',
  criteria jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint practice_feedback_score_range check (score is null or max_score is null or score <= max_score)
);
create index practice_feedback_attempt_idx on public.practice_feedback(attempt_id, created_at desc);
alter table public.practice_feedback enable row level security;
grant select, insert, update on public.practice_feedback to authenticated;
create policy "Students read own practice feedback" on public.practice_feedback for select to authenticated
  using ((select auth.uid()) = user_id or (select private.has_any_role(array['SUPER_ADMIN','ADMIN','REVIEWER'])));
create policy "Reviewers create practice feedback" on public.practice_feedback for insert to authenticated
  with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','REVIEWER'])));
create policy "Reviewers update practice feedback" on public.practice_feedback for update to authenticated
  using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','REVIEWER'])))
  with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','REVIEWER'])));

create table public.question_rubrics (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  version integer not null default 1 check (version > 0),
  max_score numeric(7,3) not null check (max_score > 0),
  criteria jsonb not null default '[]'::jsonb,
  reference_solution text,
  accepted_approaches jsonb not null default '[]'::jsonb,
  status text not null default 'DRAFT' check (status in ('DRAFT','VERIFIED','PUBLISHED')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(question_id, version)
);
alter table public.question_rubrics enable row level security;
grant select on public.question_rubrics to anon, authenticated;
grant insert, update, delete on public.question_rubrics to authenticated;
create policy "Public read published question rubrics" on public.question_rubrics for select to anon, authenticated
  using (status = 'PUBLISHED' or (select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR','REVIEWER'])));
create policy "Editors manage question rubrics" on public.question_rubrics for all to authenticated
  using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR','REVIEWER'])))
  with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR','REVIEWER'])));

create table public.ai_usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null default 'tutor' check (purpose in ('tutor','hint','review','solution','similarity')),
  created_at timestamptz not null default now()
);
create index ai_usage_events_user_created_idx on public.ai_usage_events(user_id, created_at desc);
alter table public.ai_usage_events enable row level security;
grant select, insert on public.ai_usage_events to authenticated;
create policy "Users read own AI usage" on public.ai_usage_events for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users record own AI usage" on public.ai_usage_events for insert to authenticated
  with check ((select auth.uid()) = user_id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();
