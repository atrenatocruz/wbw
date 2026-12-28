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

-- Coisas que faltam (o anfitrião põe, os amigos dizem "Eu levo")
create table public.needs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  item text not null check (char_length(item) between 1 and 80),
  category text not null default 'outros'
);
alter table public.needs enable row level security;
create policy "ler faltas" on public.needs for select using (true);
create policy "adicionar faltas" on public.needs for insert with check (true);
create policy "apagar faltas" on public.needs for delete using (true);
grant select, insert, delete on public.needs to anon, authenticated;
alter publication supabase_realtime add table public.needs;

-- Ligar um item a uma falta, e poder editar itens
alter table public.items add column need_id uuid references public.needs(id) on delete set null;
create policy "editar" on public.items for update using (true) with check (true);
grant update on public.items to anon, authenticated;

-- Spotify (ver supabase/functions/spotify). Tokens só acessíveis pelo servidor.
create table public.spotify_conta (
  id int primary key default 1 check (id = 1),
  client_id text,
  playlist_id text,
  chave text not null default replace(gen_random_uuid()::text, '-', ''),
  refresh_token text,
  access_token text,
  expires_at timestamptz
);
alter table public.spotify_conta enable row level security;
revoke all on public.spotify_conta from anon, authenticated;
grant select, update on public.spotify_conta to service_role;
insert into public.spotify_conta (id) values (1);

create table public.musicas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 40),
  uri text not null,
  titulo text not null,
  artista text not null,
  imagem text,
  destino text not null check (destino in ('playlist', 'fila'))
);
alter table public.musicas enable row level security;
create policy "ler musicas" on public.musicas for select using (true);
grant select on public.musicas to anon, authenticated;
grant select, insert on public.musicas to service_role;
alter publication supabase_realtime add table public.musicas;

-- Votação ao vivo ("Quem é mais provável"): a ronda mais recente é a atual
create table public.votacoes (
  id uuid primary key default gen_random_uuid(),
  pergunta text not null check (char_length(pergunta) <= 200),
  created_at timestamptz not null default now()
);
create table public.votos (
  votacao_id uuid not null references public.votacoes(id) on delete cascade,
  eleitor text not null check (char_length(eleitor) <= 40),
  alvo text not null check (char_length(alvo) <= 40),
  primary key (votacao_id, eleitor)
);
alter table public.votacoes enable row level security;
alter table public.votos enable row level security;
create policy "ler votacoes" on public.votacoes for select using (true);
create policy "nova votacao" on public.votacoes for insert with check (true);
create policy "ler votos" on public.votos for select using (true);
create policy "votar" on public.votos for insert with check (true);
create policy "mudar voto" on public.votos for update using (true) with check (true);
grant select, insert on public.votacoes to anon, authenticated;
grant select, insert, update on public.votos to anon, authenticated;
alter publication supabase_realtime add table public.votacoes, public.votos;

-- Prémios da noite
create table public.premios_votos (
  categoria text not null check (char_length(categoria) <= 60),
  eleitor text not null check (char_length(eleitor) <= 40),
  alvo text not null check (char_length(alvo) <= 40),
  primary key (categoria, eleitor)
);
create table public.premios_fase (
  id int primary key default 1 check (id = 1),
  fase text not null default 'auto' check (fase in ('auto', 'aberta', 'revelada'))
);
insert into public.premios_fase (id, fase) values (1, 'auto');
alter table public.premios_votos enable row level security;
alter table public.premios_fase enable row level security;
create policy "ler premios" on public.premios_votos for select using (true);
create policy "votar premio" on public.premios_votos for insert with check (true);
create policy "mudar premio" on public.premios_votos for update using (true) with check (true);
create policy "ler fase" on public.premios_fase for select using (true);
create policy "mudar fase" on public.premios_fase for update using (true) with check (true);
grant select, insert, update on public.premios_votos to anon, authenticated;
grant select, update on public.premios_fase to anon, authenticated;
alter publication supabase_realtime add table public.premios_votos, public.premios_fase;

-- Desafios surpresa: a foto guarda o desafio que cumpriu
alter table public.photos add column desafio text check (char_length(desafio) <= 200);

-- Miniatura da foto (para a grelha da timeline carregar depressa)
alter table public.photos add column thumb text check (char_length(thumb) <= 80);

-- Quem está cá
create table public.pessoas (
  name text primary key check (char_length(name) between 1 and 40),
  criado timestamptz not null default now()
);
alter table public.pessoas enable row level security;
create policy "ler pessoas" on public.pessoas for select using (true);
create policy "entrar" on public.pessoas for insert with check (true);
grant select, insert on public.pessoas to anon, authenticated;
alter publication supabase_realtime add table public.pessoas;

-- Avisos (web push). As chaves VAPID e o segredo estão só na tabela avisos_config (não vão para o git).
create extension if not exists pg_cron;
create extension if not exists pg_net;
create table public.push_subs (
  endpoint text primary key check (char_length(endpoint) <= 600),
  name text check (char_length(name) <= 40),
  sub jsonb not null,
  criado timestamptz not null default now()
);
alter table public.push_subs enable row level security;
grant select, delete on public.push_subs to service_role;
create table public.avisos_config (chave text primary key, valor text not null); -- vapid_publica, vapid_privada, segredo
alter table public.avisos_config enable row level security;
revoke all on public.avisos_config from anon, authenticated;
grant select on public.avisos_config to service_role;
-- Funções: guardar_sub (app), avisar, avisar_premios (trigger em premios_fase), aviso_programado
-- Horário (pg_cron, hora de Lisboa = UTC no inverno):
--   avisos-31dez '0,30 21-23 31 12 *'  e  avisos-1jan '0,30 0-3 1 1 *'  -> aviso_programado()
--   aviso-recap  '0 10 1 1 *'

-- Photo Roulette: fotos da galeria (storage fotos/roleta/<partida>/), palpites e pontos
create table public.pr_partidas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  estado text not null default 'lobby' check (estado in ('lobby','jogo','fim')),
  fotos uuid[] not null default '{}',
  ronda int not null default 0
);
create table public.pr_fotos (
  id uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.pr_partidas(id) on delete cascade,
  name text not null,
  path text not null,
  created_at timestamptz not null default now()
);
create table public.pr_palpites (
  partida_id uuid not null references public.pr_partidas(id) on delete cascade,
  foto_id uuid not null references public.pr_fotos(id) on delete cascade,
  name text not null,
  palpite text not null,
  pontos int not null default 0,
  created_at timestamptz not null default now(),
  primary key (foto_id, name)
);
alter table public.pr_partidas enable row level security;
alter table public.pr_fotos enable row level security;
alter table public.pr_palpites enable row level security;
create policy "ler partidas" on public.pr_partidas for select using (true);
create policy "nova partida" on public.pr_partidas for insert with check (true);
create policy "mudar partida" on public.pr_partidas for update using (true) with check (true);
create policy "apagar partida" on public.pr_partidas for delete using (true);
create policy "ler pr fotos" on public.pr_fotos for select using (true);
create policy "nova pr foto" on public.pr_fotos for insert with check (true);
create policy "apagar pr foto" on public.pr_fotos for delete using (true);
create policy "ler palpites" on public.pr_palpites for select using (true);
create policy "palpitar" on public.pr_palpites for insert with check (true);
grant select, insert, update, delete on public.pr_partidas to anon, authenticated;
grant select, insert, delete on public.pr_fotos to anon, authenticated;
grant select, insert on public.pr_palpites to anon, authenticated;
alter publication supabase_realtime add table public.pr_partidas, public.pr_fotos, public.pr_palpites;

-- Infiltrado: palavras secretas, pistas em voz alta e voto secreto (cada um no seu telemóvel)
create table public.inf_partidas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  estado text not null default 'sala' check (estado in ('sala','jogo','voto','white','fim')),
  ronda int not null default 1,
  civil text,
  infiltrado text,
  ordem text[] not null default '{}',
  ultimo text,
  aviso text,
  vencedor text
);
create table public.inf_jogadores (
  partida_id uuid not null references public.inf_partidas(id) on delete cascade,
  name text not null,
  papel text check (papel in ('civil','infiltrado','white')),
  vivo boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (partida_id, name)
);
create table public.inf_votos (
  partida_id uuid not null references public.inf_partidas(id) on delete cascade,
  ronda int not null,
  eleitor text not null,
  alvo text not null,
  primary key (partida_id, ronda, eleitor)
);
alter table public.inf_partidas enable row level security;
alter table public.inf_jogadores enable row level security;
alter table public.inf_votos enable row level security;
create policy "ler inf partidas" on public.inf_partidas for select using (true);
create policy "nova inf partida" on public.inf_partidas for insert with check (true);
create policy "mudar inf partida" on public.inf_partidas for update using (true) with check (true);
create policy "apagar inf partida" on public.inf_partidas for delete using (true);
create policy "ler inf jogadores" on public.inf_jogadores for select using (true);
create policy "entrar inf" on public.inf_jogadores for insert with check (true);
create policy "mudar inf jogador" on public.inf_jogadores for update using (true) with check (true);
create policy "sair inf" on public.inf_jogadores for delete using (true);
create policy "ler inf votos" on public.inf_votos for select using (true);
create policy "votar inf" on public.inf_votos for insert with check (true);
grant select, insert, update, delete on public.inf_partidas to anon, authenticated;
grant select, insert, update, delete on public.inf_jogadores to anon, authenticated;
grant select, insert on public.inf_votos to anon, authenticated;
alter publication supabase_realtime add table public.inf_partidas, public.inf_jogadores, public.inf_votos;

-- Info da festa (uma só linha, os anfitriões editam na app)
create table public.info_festa (
  id int primary key default 1 check (id = 1),
  morada text not null default '' check (char_length(morada) <= 200),
  hora text not null default '' check (char_length(hora) <= 80),
  wifi text not null default '' check (char_length(wifi) <= 80),
  wifi_pass text not null default '' check (char_length(wifi_pass) <= 80),
  contactos text not null default '' check (char_length(contactos) <= 300),
  notas text not null default '' check (char_length(notas) <= 500)
);
insert into public.info_festa (id) values (1);
alter table public.info_festa enable row level security;
create policy "ler info" on public.info_festa for select using (true);
create policy "mudar info" on public.info_festa for update using (true) with check (true);
grant select, update on public.info_festa to anon, authenticated;

-- Bingo: casas marcadas por cada pessoa (o cartão sai do nome, não se guarda)
create table public.bingo (
  name text primary key check (char_length(name) between 1 and 40),
  marcas int[] not null default '{}' check (cardinality(marcas) <= 16),
  linha timestamptz,
  cheio timestamptz
);
alter table public.bingo enable row level security;
create policy "ler bingo" on public.bingo for select using (true);
create policy "jogar bingo" on public.bingo for insert with check (true);
create policy "marcar bingo" on public.bingo for update using (true) with check (true);
grant select, insert, update on public.bingo to anon, authenticated;
alter publication supabase_realtime add table public.info_festa, public.bingo;

-- Lembrete a quem está na app e ainda não disse o que traz. Texto fixo e no máximo 1 por dia
create table public.lembretes (id int primary key default 1 check (id = 1), ultimo timestamptz not null default '-infinity');
insert into public.lembretes (id) values (1);
alter table public.lembretes enable row level security;
revoke all on public.lembretes from anon, authenticated;
create function public.lembrar_faltas() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int := 0; r record;
begin
  update lembretes set ultimo = now() where id = 1
    and (ultimo at time zone 'Europe/Lisbon')::date < (now() at time zone 'Europe/Lisbon')::date;
  if not found then return jsonb_build_object('espera', true); end if;
  for r in
    select p.name from pessoas p
    where not exists (select 1 from items i where i.name = p.name)
      and exists (select 1 from push_subs s where s.name = p.name)
  loop
    perform avisar('O que trazes para a festa?', 'Ainda não disseste na app. Escolhe uma coisa da lista.', '/', r.name);
    n := n + 1;
  end loop;
  if n = 0 then update lembretes set ultimo = '-infinity' where id = 1; end if;
  return jsonb_build_object('enviados', n);
end $$;
revoke execute on function public.lembrar_faltas() from public;
grant execute on function public.lembrar_faltas() to anon, authenticated;
