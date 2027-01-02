-- Period closes - automatic week and year summaries of real activities and movements.

create table if not exists public.resumen_periodo (
  id text primary key,
  tipo text not null check (tipo in ('semana', 'anio', 'apertura')),
  desde date not null,
  hasta date not null,
  cerrado_en timestamptz not null default now(),
  payload jsonb not null
);

create index if not exists resumen_periodo_hasta_idx on public.resumen_periodo (hasta desc);

alter table public.marca_usuario add column if not exists creado timestamptz;
alter table public.area_dibujada add column if not exists creado timestamptz;

alter table public.resumen_periodo enable row level security;

grant select, insert, update, delete on public.resumen_periodo to anon, authenticated;
grant select, insert, update, delete on public.resumen_periodo to service_role;

drop policy if exists resumen_periodo_todo on public.resumen_periodo;
create policy resumen_periodo_todo on public.resumen_periodo for all to anon, authenticated using (true) with check (true);

do $$
begin
  alter publication supabase_realtime add table public.resumen_periodo;
exception when duplicate_object then null;
end $$;
