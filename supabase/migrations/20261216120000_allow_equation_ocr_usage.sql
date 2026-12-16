alter table public.ai_usage_events drop constraint if exists ai_usage_events_purpose_check;
alter table public.ai_usage_events add constraint ai_usage_events_purpose_check
  check (purpose in ('tutor','hint','review','solution','similarity','grade','equation_ocr'));
