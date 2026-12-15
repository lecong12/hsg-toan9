alter function public.handle_new_user() set schema private;
revoke all on function private.handle_new_user() from public, anon, authenticated;
