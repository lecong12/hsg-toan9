create table public.question_set_questions (
 question_set_id uuid not null references public.question_sets(id) on delete cascade,
 question_id uuid not null references public.questions(id) on delete cascade,
 position integer,
 primary key(question_set_id,question_id)
);
create table public.method_topics (
 method_id uuid not null references public.methods(id) on delete cascade,
 topic_id uuid not null references public.topics(id) on delete cascade,
 primary key(method_id,topic_id)
);
create table public.dictionary_values (
 id uuid primary key default gen_random_uuid(),
 category_type text not null,
 value text not null,
 description text,
 unique(category_type,value)
);
create table public.workbook_logs (
 id uuid primary key default gen_random_uuid(),
 business_code text not null unique,
 changed_on date,
 category text,
 action text,
 before_count integer,
 after_count integer,
 actor text,
 notes text,
 related_file text,
 post_check text,
 remaining_items text,
 created_at timestamptz not null default now()
);
alter table public.question_set_questions enable row level security;
alter table public.method_topics enable row level security;
alter table public.dictionary_values enable row level security;
alter table public.workbook_logs enable row level security;
create policy "public read question set links" on public.question_set_questions for select to anon,authenticated using (exists(select 1 from public.questions q where q.id=question_id and q.publication_status='PUBLISHED'));
create policy "public read method topic links" on public.method_topics for select to anon,authenticated using (exists(select 1 from public.methods m where m.id=method_id and m.publication_status='PUBLISHED'));
create policy "public read dictionary values" on public.dictionary_values for select to anon,authenticated using (true);
revoke all on public.question_set_questions,public.method_topics,public.dictionary_values,public.workbook_logs from anon,authenticated;
grant select on public.question_set_questions,public.method_topics,public.dictionary_values to anon,authenticated;
create or replace function private.has_any_role(allowed text[]) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.user_roles ur where ur.user_id=(select auth.uid()) and ur.role=any(allowed)) $$;
revoke all on function private.has_any_role(text[]) from public;
grant usage on schema private to authenticated;
grant execute on function private.has_any_role(text[]) to authenticated;
create policy "admins manage sources" on public.sources for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage documents" on public.documents for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage exams" on public.exams for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage topics" on public.topics for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage methods" on public.methods for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage question sets" on public.question_sets for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage questions" on public.questions for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage solutions" on public.solutions for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR','REVIEWER']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR','REVIEWER'])));
create policy "admins manage question links" on public.exam_questions for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage topic links" on public.question_topics for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage method links" on public.question_methods for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage set links" on public.question_set_questions for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage method topic links" on public.method_topics for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins manage dictionary" on public.dictionary_values for all to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR']))) with check ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins read imports" on public.import_jobs for select to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins read import records" on public.import_records for select to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
create policy "admins read audit logs" on public.audit_logs for select to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN'])));
create policy "admins read workbook logs" on public.workbook_logs for select to authenticated using ((select private.has_any_role(array['SUPER_ADMIN','ADMIN','EDITOR'])));
grant select,insert,update,delete on public.sources,public.documents,public.exams,public.topics,public.methods,public.question_sets,public.questions,public.solutions,public.exam_questions,public.question_topics,public.question_methods,public.question_set_questions,public.method_topics,public.dictionary_values to authenticated;
grant select on public.import_jobs,public.import_records,public.audit_logs,public.workbook_logs to authenticated;