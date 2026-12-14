alter table public.workbook_logs drop constraint if exists workbook_logs_business_code_key;
alter table public.workbook_logs add column row_key text;
update public.workbook_logs set row_key=business_code||'-'||id::text where row_key is null;
alter table public.workbook_logs alter column row_key set not null;
create unique index workbook_logs_row_key_uidx on public.workbook_logs(row_key);
create index workbook_logs_business_code_idx on public.workbook_logs(business_code);