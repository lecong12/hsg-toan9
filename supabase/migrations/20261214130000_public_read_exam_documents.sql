create policy "public read exam documents"
on public.documents for select to anon, authenticated using (true);
