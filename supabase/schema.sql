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
