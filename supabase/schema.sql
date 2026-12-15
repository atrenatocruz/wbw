-- Corre isto no SQL Editor do Supabase
create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 40),
  item text not null check (char_length(item) between 1 and 80),
  category text not null
);

alter table items enable row level security;

-- Festa entre amigos: qualquer pessoa com o link pode ver, adicionar e apagar
create policy "ler" on items for select using (true);
create policy "adicionar" on items for insert with check (true);
create policy "apagar" on items for delete using (true);

alter publication supabase_realtime add table items;

-- Fotos da timeline
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  taken_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 40),
  path text not null
);

alter table photos enable row level security;
create policy "ler fotos" on photos for select using (true);
create policy "adicionar fotos" on photos for insert with check (true);
create policy "apagar fotos" on photos for delete using (true);

alter publication supabase_realtime add table photos;

-- Bucket público para os ficheiros das fotos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "upload fotos" on storage.objects for insert with check (bucket_id = 'fotos');
create policy "ver fotos" on storage.objects for select using (bucket_id = 'fotos');
create policy "apagar fotos storage" on storage.objects for delete using (bucket_id = 'fotos');

-- Projetos novos não dão acesso automático às tabelas
grant select, insert, delete on public.items to anon, authenticated;
grant select, insert, delete on public.photos to anon, authenticated;

-- Reações às fotos da timeline
create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  photo_id uuid not null references public.photos(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  emoji text not null check (emoji in ('🔥','😂','❤️','🥳')),
  unique (photo_id, name, emoji)
);
alter table public.reactions enable row level security;
create policy "ler reacoes" on public.reactions for select using (true);
create policy "adicionar reacoes" on public.reactions for insert with check (true);
create policy "apagar reacoes" on public.reactions for delete using (true);
grant select, insert, delete on public.reactions to anon, authenticated;
alter publication supabase_realtime add table public.reactions;
