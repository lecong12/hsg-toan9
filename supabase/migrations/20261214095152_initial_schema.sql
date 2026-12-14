create extension if not exists pgcrypto;
create schema if not exists private;

create type public.publication_status as enum ('DRAFT','SUBMITTED','REVIEWING','VERIFIED','PUBLISHED','REJECTED','NEEDS_REVISION','DISPUTED');
create type public.solution_origin as enum ('WORKBOOK','OFFICIAL_SOURCE','INDEPENDENT_REVIEW','AI_ASSISTED');
create type public.import_status as enum ('PENDING','VALIDATING','VALIDATED','IMPORTED','FAILED');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);
create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('SUPER_ADMIN','ADMIN','EDITOR','REVIEWER')),
  created_at timestamptz not null default now(),
  primary key(user_id, role)
);
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  business_code text not null unique,
  name text not null,
  source_type text,
  organization text,
  url text,
  scope text,
  reliability text,
  checked_at date,
  notes text,
  access_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  business_code text unique,
  source_id uuid references public.sources(id) on delete set null,
  title text not null,
  original_filename text,
  file_url text,
  page_count integer,
  collected_at date,
  verification_status text,
  notes text,
  created_at timestamptz not null default now()
);
create table public.exams (
  id uuid primary key default gen_random_uuid(),
  business_code text not null unique,
  title text not null,
  school_year text,
  province text,
  exam_level text,
  organizer text,
  subject text default 'Toán',
  duration text,
  score_scale text,
  exam_type text,
  source_id uuid references public.sources(id) on delete set null,
  document_id uuid references public.documents(id) on delete set null,
  collected_at date,
  verification_status text,
  notes text,
  publication_status public.publication_status not null default 'DRAFT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  business_code text not null unique,
  name text not null,
  domain text,
  scope text,
  foundation text,
  problem_types text,
  learning_content text,
  status text,
  version text,
  publication_status public.publication_status not null default 'DRAFT',
  created_at timestamptz not null default now()
);
create table public.methods (
  id uuid primary key default gen_random_uuid(),
  business_code text not null unique,
  name text not null,
  domain text,
  recognition_signs text,
  procedure text,
  example text,
  common_errors text,
  status text,
  idea text,
  conditions text,
  limitations text,
  publication_status public.publication_status not null default 'DRAFT',
  created_at timestamptz not null default now()
);
create table public.theorems (
  id uuid primary key default gen_random_uuid(),
  business_code text unique,
  name text not null,
  statement text,
  conditions text,
  proof text,
  usage_idea text,
  verification_status text,
  created_at timestamptz not null default now()
);
create table public.question_sets (
  id uuid primary key default gen_random_uuid(),
  business_code text not null unique,
  name text not null,
  domain text,
  statement text,
  conditions text,
  proof text,
  usage_idea text,
  example text,
  application_question_codes text[],
  verification_status text,
  created_at timestamptz not null default now()
);
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  business_code text not null unique,
  original_statement text not null,
  normalized_statement text,
  source_exam_id uuid references public.exams(id) on delete set null,
  question_number text,
  school_year text,
  province text,
  topic text,
  problem_type text,
  difficulty text,
  workbook_method text,
  workbook_set text,
  verification_status text,
  source_description text,
  notes text,
  digitization_status text,
  solution_document text,
  publication_status public.publication_status not null default 'DRAFT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.solutions (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  origin public.solution_origin not null,
  content text not null,
  verification_status text,
  source_description text,
  reviewer_id uuid references auth.users(id) on delete set null,
  is_preferred boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.exam_questions (
  exam_id uuid not null references public.exams(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  position integer,
  primary key(exam_id, question_id)
);
create table public.question_topics (
  question_id uuid not null references public.questions(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  primary key(question_id, topic_id)
);
create table public.question_methods (
  question_id uuid not null references public.questions(id) on delete cascade,
  method_id uuid not null references public.methods(id) on delete cascade,
  primary key(question_id, method_id)
);
create table public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  status public.import_status not null default 'PENDING',
  row_counts jsonb not null default '{}'::jsonb,
  error_report jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create table public.import_records (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.import_jobs(id) on delete cascade,
  sheet_name text not null,
  business_code text,
  row_number integer,
  outcome text not null,
  details jsonb not null default '{}'::jsonb
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index questions_search_idx on public.questions using gin (to_tsvector('simple', coalesce(normalized_statement, original_statement)));
create index questions_province_idx on public.questions(province);
create index exams_province_year_idx on public.exams(province, school_year);
create index solutions_question_idx on public.solutions(question_id);

-- RLS is enabled on every exposed table.
do $$
declare t text;
begin
  foreach t in array array['profiles','user_roles','sources','documents','exams','topics','methods','theorems','question_sets','questions','solutions','exam_questions','question_topics','question_methods','import_jobs','import_records','audit_logs']
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

-- Public reads are limited to published learning content and associated records.
create policy "public read published exams" on public.exams for select to anon, authenticated using (publication_status='PUBLISHED');
create policy "public read published questions" on public.questions for select to anon, authenticated using (publication_status='PUBLISHED');
create policy "public read published topics" on public.topics for select to anon, authenticated using (publication_status='PUBLISHED');
create policy "public read published methods" on public.methods for select to anon, authenticated using (publication_status='PUBLISHED');
create policy "public read theorems" on public.theorems for select to anon, authenticated using (verification_status='VERIFIED');
create policy "public read solutions of published questions" on public.solutions for select to anon, authenticated using (
  exists(select 1 from public.questions q where q.id=question_id and q.publication_status='PUBLISHED')
);
create policy "public read exam links" on public.exam_questions for select to anon, authenticated using (
  exists(select 1 from public.exams e where e.id=exam_id and e.publication_status='PUBLISHED')
);
create policy "public read question topics" on public.question_topics for select to anon, authenticated using (
  exists(select 1 from public.questions q where q.id=question_id and q.publication_status='PUBLISHED')
);
create policy "public read question methods" on public.question_methods for select to anon, authenticated using (
  exists(select 1 from public.questions q where q.id=question_id and q.publication_status='PUBLISHED')
);
-- Private operational tables: no anon/authenticated policies. Server-side service role only.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.exams, public.questions, public.topics, public.methods, public.theorems,
 public.solutions, public.exam_questions, public.question_topics, public.question_methods to anon, authenticated;
