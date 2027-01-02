-- EpuyenSim schema - shared public figures, notes, notices and map drawings.

create table if not exists public.conjunto_publico (
  id text primary key,
  payload jsonb not null,
  actualizado_en timestamptz not null default now()
);

create table if not exists public.dataset_csv (
  id text primary key,
  archivo text not null,
  filas jsonb not null,
  actualizado_en timestamptz not null default now()
);

create table if not exists public.material_nota (
  id text primary key,
  titulo text not null,
  descripcion text not null default '',
  motivo text not null default '',
  confidencialidad text not null default '',
  tipo_documento text not null default '',
  destinatario text not null default 'Todos',
  origen text not null check (origen in ('archivo', 'link')),
  nombre_archivo text not null default '',
  mime text not null default '',
  contenido_texto text not null default '',
  imagen text not null default '',
  enlace text not null default '',
  archivo_path text not null default '',
  creado timestamptz not null default now()
);

create table if not exists public.aviso_manual (
  id text primary key,
  titulo text not null,
  descripcion text not null default '',
  fecha date not null
);

create table if not exists public.capa_trabajo (
  id text primary key,
  nombre text not null,
  visible boolean not null,
  origen text not null check (origen in ('general', 'gabinete', 'nueva')),
  orden integer not null
);

create table if not exists public.marca_usuario (
  id text primary key,
  lat double precision not null,
  lng double precision not null,
  titulo text not null,
  descripcion text not null default '',
  categoria text not null,
  capa_id text not null references public.capa_trabajo (id),
  creado timestamptz
);

create table if not exists public.area_dibujada (
  id text primary key,
  nombre text not null,
  titulo text not null,
  descripcion text not null default '',
  categoria text not null,
  capa_id text not null references public.capa_trabajo (id),
  puntos jsonb not null,
  creado timestamptz
);

create table if not exists public.resumen_periodo (
  id text primary key,
  tipo text not null check (tipo in ('semana', 'anio', 'apertura')),
  desde date not null,
  hasta date not null,
  cerrado_en timestamptz not null default now(),
  payload jsonb not null
);

create index if not exists marca_usuario_capa_id_idx on public.marca_usuario (capa_id);
create index if not exists area_dibujada_capa_id_idx on public.area_dibujada (capa_id);
create index if not exists aviso_manual_fecha_idx on public.aviso_manual (fecha);
create index if not exists material_nota_creado_idx on public.material_nota (creado desc);
create index if not exists resumen_periodo_hasta_idx on public.resumen_periodo (hasta desc);

alter table public.conjunto_publico enable row level security;
alter table public.dataset_csv enable row level security;
alter table public.material_nota enable row level security;
alter table public.aviso_manual enable row level security;
alter table public.capa_trabajo enable row level security;
alter table public.marca_usuario enable row level security;
alter table public.area_dibujada enable row level security;
alter table public.resumen_periodo enable row level security;

grant select on public.conjunto_publico to anon, authenticated;
grant select on public.dataset_csv to anon, authenticated;
grant select, insert, update, delete on public.material_nota to anon, authenticated;
grant select, insert, update, delete on public.aviso_manual to anon, authenticated;
grant select, insert, update, delete on public.capa_trabajo to anon, authenticated;
grant select, insert, update, delete on public.marca_usuario to anon, authenticated;
grant select, insert, update, delete on public.area_dibujada to anon, authenticated;
grant select, insert, update, delete on public.resumen_periodo to anon, authenticated;
grant select, insert, update, delete on public.conjunto_publico to service_role;
grant select, insert, update, delete on public.dataset_csv to service_role;
grant select, insert, update, delete on public.material_nota to service_role;
grant select, insert, update, delete on public.aviso_manual to service_role;
grant select, insert, update, delete on public.capa_trabajo to service_role;
grant select, insert, update, delete on public.marca_usuario to service_role;
grant select, insert, update, delete on public.area_dibujada to service_role;
grant select, insert, update, delete on public.resumen_periodo to service_role;

drop policy if exists conjunto_publico_lectura on public.conjunto_publico;
create policy conjunto_publico_lectura on public.conjunto_publico for select to anon, authenticated using (true);

drop policy if exists dataset_csv_lectura on public.dataset_csv;
create policy dataset_csv_lectura on public.dataset_csv for select to anon, authenticated using (true);

drop policy if exists material_nota_todo on public.material_nota;
create policy material_nota_todo on public.material_nota for all to anon, authenticated using (true) with check (true);

drop policy if exists aviso_manual_todo on public.aviso_manual;
create policy aviso_manual_todo on public.aviso_manual for all to anon, authenticated using (true) with check (true);

drop policy if exists capa_trabajo_todo on public.capa_trabajo;
create policy capa_trabajo_todo on public.capa_trabajo for all to anon, authenticated using (true) with check (true);

drop policy if exists marca_usuario_todo on public.marca_usuario;
create policy marca_usuario_todo on public.marca_usuario for all to anon, authenticated using (true) with check (true);

drop policy if exists area_dibujada_todo on public.area_dibujada;
create policy area_dibujada_todo on public.area_dibujada for all to anon, authenticated using (true) with check (true);

drop policy if exists resumen_periodo_todo on public.resumen_periodo;
create policy resumen_periodo_todo on public.resumen_periodo for all to anon, authenticated using (true) with check (true);

insert into storage.buckets (id, name, public)
values ('materiales', 'materiales', true)
on conflict (id) do update set public = true;

drop policy if exists materiales_lectura on storage.objects;
create policy materiales_lectura on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'materiales');

drop policy if exists materiales_alta on storage.objects;
create policy materiales_alta on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'materiales');

do $$
begin
  alter publication supabase_realtime add table public.conjunto_publico;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.material_nota;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.aviso_manual;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.capa_trabajo;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.marca_usuario;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.area_dibujada;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.resumen_periodo;
exception when duplicate_object then null;
end $$;
