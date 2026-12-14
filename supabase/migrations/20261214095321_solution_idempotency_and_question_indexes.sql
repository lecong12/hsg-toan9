create unique index solutions_question_origin_content_uidx on public.solutions(question_id,origin,content);
create index questions_topic_text_idx on public.questions(topic);
create index questions_problem_type_idx on public.questions(problem_type);
create index questions_school_year_idx on public.questions(school_year);