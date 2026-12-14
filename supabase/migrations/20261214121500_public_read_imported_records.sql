-- Publicly expose imported academic records for browsing.
-- This policy grants read-only access; publication_status remains unchanged
-- and the UI must label records that have not been reviewed.
create policy "public read imported questions"
on public.questions for select to anon, authenticated using (true);

create policy "public read imported exams"
on public.exams for select to anon, authenticated using (true);

create policy "public read imported topics"
on public.topics for select to anon, authenticated using (true);

create policy "public read imported methods"
on public.methods for select to anon, authenticated using (true);

create policy "public read imported question solutions"
on public.solutions for select to anon, authenticated using (true);
