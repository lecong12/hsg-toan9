-- Normalize searchable Vietnamese text once on write, then search and paginate in PostgreSQL.
create extension if not exists unaccent;
create extension if not exists pg_trgm;

create or replace function public.hsg_normalize_search(input text)
returns text
language sql
immutable
parallel safe
as $$
  select replace(unaccent('unaccent', lower(coalesce(input, ''))), 'đ', 'd');
$$;

alter table public.questions
  add column if not exists search_text text not null default '';
alter table public.exams
  add column if not exists search_text text not null default '';

create or replace function public.refresh_question_search_text()
returns trigger
language plpgsql
as $$
begin
  new.search_text := public.hsg_normalize_search(concat_ws(' ',
    new.business_code, new.original_statement, new.normalized_statement,
    new.topic, new.problem_type, new.difficulty, new.publication_status,
    new.school_year, new.province, new.question_number, new.workbook_method,
    new.workbook_set, new.verification_status, new.digitization_status,
    new.source_description, new.notes
  ));
  return new;
end;
$$;

create or replace function public.refresh_exam_search_text()
returns trigger
language plpgsql
as $$
declare
  document_name text;
begin
  select d.original_filename into document_name
  from public.documents d where d.id = new.document_id;

  new.search_text := public.hsg_normalize_search(concat_ws(' ',
    new.business_code, new.title, new.organizer, new.province, new.school_year,
    new.exam_level, new.exam_type, new.duration, new.verification_status,
    new.publication_status, document_name
  ));
  return new;
end;
$$;

drop trigger if exists questions_refresh_search_text on public.questions;
create trigger questions_refresh_search_text
before insert or update on public.questions
for each row execute function public.refresh_question_search_text();

drop trigger if exists exams_refresh_search_text on public.exams;
create trigger exams_refresh_search_text
before insert or update on public.exams
for each row execute function public.refresh_exam_search_text();

update public.questions set search_text = public.hsg_normalize_search(concat_ws(' ',
  business_code, original_statement, normalized_statement, topic, problem_type,
  difficulty, publication_status, school_year, province, question_number,
  workbook_method, workbook_set, verification_status, digitization_status,
  source_description, notes
));

update public.exams e set search_text = public.hsg_normalize_search(concat_ws(' ',
  e.business_code, e.title, e.organizer, e.province, e.school_year, e.exam_level,
  e.exam_type, e.duration, e.verification_status, e.publication_status, d.original_filename
))
from public.documents d where d.id = e.document_id;

update public.exams e set search_text = public.hsg_normalize_search(concat_ws(' ',
  e.business_code, e.title, e.organizer, e.province, e.school_year, e.exam_level,
  e.exam_type, e.duration, e.verification_status, e.publication_status
))
where e.document_id is null;

create index if not exists questions_search_text_trgm_idx
  on public.questions using gin (search_text gin_trgm_ops);
create index if not exists exams_search_text_trgm_idx
  on public.exams using gin (search_text gin_trgm_ops);
