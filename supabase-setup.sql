-- StudioWS: permissões públicas de leitura e administração restrita.
-- Execute no SQL Editor do Supabase depois de criar o projeto.

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null,
  type text not null default 'PROJETO',
  link text not null default '',
  created_at timestamptz not null default now(),
  constraint projects_link_http check (link = '' or link ~* '^https?://')
);

alter table public.projects enable row level security;

-- Visitantes podem apenas consultar os projetos publicados.
revoke all on table public.projects from public, anon, authenticated;
grant select on table public.projects to anon, authenticated;
grant insert, update, delete on table public.projects to authenticated;

drop policy if exists "Projects are public to read" on public.projects;
create policy "Projects are public to read"
  on public.projects for select
  to anon, authenticated
  using (true);

-- Limpa políticas antigas, caso o script seja executado novamente.
drop policy if exists "Only the owner can add projects" on public.projects;
drop policy if exists "Only the owner can update projects" on public.projects;
drop policy if exists "Only the owner can delete projects" on public.projects;
drop policy if exists "Only admins can insert projects" on public.projects;
drop policy if exists "Only admins can update projects" on public.projects;
drop policy if exists "Only admins can delete projects" on public.projects;

create policy "Only admins can insert projects"
  on public.projects for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Only admins can update projects"
  on public.projects for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Only admins can delete projects"
  on public.projects for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Projetos iniciais (não duplica se os IDs já existirem).
insert into public.projects (id, name, category, description, type, link)
values
  ('00000000-0000-4000-8000-000000000001', 'Aquário virtual', 'HTML · CSS · JAVASCRIPT', 'Um ambiente marinho interativo com peixes animados.', 'INTERATIVO', ''),
  ('00000000-0000-4000-8000-000000000002', 'Laboratório digital', 'EXPERIMENTOS', 'Experimentos e ideias para explorar novas possibilidades.', 'EXPERIMENTO', ''),
  ('00000000-0000-4000-8000-000000000003', 'Aprender brincando', 'JOGOS DIDÁTICOS', 'Jogos e experiências para aprender ciência.', 'EDUCAÇÃO', '')
on conflict (id) do nothing;

-- Depois de criar sua conta em Authentication > Users, copie o UUID dela
-- e execute o comando abaixo substituindo SEU_UUID:
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{\"role\":\"admin\"}'::jsonb
-- where id = 'SEU_UUID';
--
-- Atribua o papel somente a contas confiáveis. Nunca use user_metadata
-- para autorização. Nunca exponha chaves secret/service_role no navegador.
