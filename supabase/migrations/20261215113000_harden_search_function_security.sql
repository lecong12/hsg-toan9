-- Keep extensions out of the exposed public schema and pin function search paths.
create schema if not exists extensions;

alter extension unaccent set schema extensions;
alter extension pg_trgm set schema extensions;

create or replace function public.hsg_normalize_search(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select replace(
    extensions.unaccent('extensions.unaccent'::regdictionary, lower(coalesce(input, ''))),
    'đ',
    'd'
  );
$$;

create or replace function public.refresh_question_search_text()
returns trigger
language plpgsql
set search_path = ''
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
set search_path = ''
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
