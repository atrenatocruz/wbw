-- Infiltrado sem batota.
--
-- Antes, as palavras (civil e infiltrado), o papel de cada jogador e os votos iam
-- todos para o telemóvel de todos: bastava abrir a consola do browser para ver
-- quem era o infiltrado. Agora a app só fala com as funções inf_*, que devolvem
-- apenas o que é de quem pergunta.
--
-- Corre isto ANTES de publicar a versão nova da app. É só acréscimo: a app que
-- está no ar continua a funcionar como antes.
--
-- Depois de a versão nova estar publicada e testada, corre o ficheiro
-- 20261228_03_infiltrado_fechar.sql para fechar o acesso direto às tabelas.

-- Os pares de palavras passam a viver na base de dados (antes só no código)
create table if not exists public.inf_pares (
  id serial primary key,
  civil text not null,
  infiltrado text not null
);
alter table public.inf_pares enable row level security;
revoke all on public.inf_pares from anon, authenticated;

do $$
begin
  if not exists (select 1 from public.inf_pares) then
    insert into public.inf_pares (civil, infiltrado) values
      ('Café', 'Chá'),
      ('Pizza', 'Hambúrguer'),
      ('Sushi', 'Ramen'),
      ('Gelado', 'Iogurte'),
      ('Pão', 'Tosta'),
      ('Cerveja', 'Sidra'),
      ('Vinho', 'Sangria'),
      ('Chocolate', 'Caramelo'),
      ('Bolacha', 'Bolo'),
      ('Batata frita', 'Nachos'),
      ('Laranja', 'Tangerina'),
      ('Morango', 'Framboesa'),
      ('Queijo', 'Manteiga'),
      ('Bacalhau', 'Salmão'),
      ('Francesinha', 'Bifana'),
      ('Pastel de nata', 'Bola de Berlim'),
      ('Sopa', 'Caldo'),
      ('Arroz', 'Massa'),
      ('Ketchup', 'Maionese'),
      ('Pipocas', 'Amendoins'),
      ('Sofá', 'Cama'),
      ('Garfo', 'Colher'),
      ('Escova de dentes', 'Pente'),
      ('Almofada', 'Cobertor'),
      ('Espelho', 'Janela'),
      ('Chave', 'Cadeado'),
      ('Relógio', 'Pulseira'),
      ('Óculos', 'Lentes'),
      ('Mochila', 'Mala'),
      ('Guarda-chuva', 'Chapéu'),
      ('Caneta', 'Lápis'),
      ('Tesoura', 'Faca'),
      ('Vela', 'Lanterna'),
      ('Frigorífico', 'Congelador'),
      ('Duche', 'Banheira'),
      ('Praia', 'Piscina'),
      ('Hospital', 'Farmácia'),
      ('Escola', 'Universidade'),
      ('Cinema', 'Teatro'),
      ('Ginásio', 'Piscina municipal'),
      ('Aeroporto', 'Estação de comboios'),
      ('Supermercado', 'Mercado'),
      ('Hotel', 'Hostel'),
      ('Biblioteca', 'Livraria'),
      ('Discoteca', 'Bar'),
      ('Montanha', 'Colina'),
      ('Rio', 'Lago'),
      ('Castelo', 'Palácio'),
      ('Igreja', 'Capela'),
      ('Restaurante', 'Café'),
      ('Cão', 'Lobo'),
      ('Gato', 'Tigre'),
      ('Golfinho', 'Tubarão'),
      ('Cavalo', 'Burro'),
      ('Galinha', 'Pato'),
      ('Abelha', 'Vespa'),
      ('Coelho', 'Lebre'),
      ('Leão', 'Tigre'),
      ('Rato', 'Hamster'),
      ('Pinguim', 'Gaivota'),
      ('Bicicleta', 'Trotinete'),
      ('Carro', 'Mota'),
      ('Avião', 'Helicóptero'),
      ('Barco', 'Navio'),
      ('Metro', 'Elétrico'),
      ('Autocarro', 'Comboio'),
      ('Táxi', 'Uber'),
      ('Futebol', 'Futsal'),
      ('Ténis', 'Padel'),
      ('Natação', 'Surf'),
      ('Ski', 'Snowboard'),
      ('Xadrez', 'Damas'),
      ('Karaoke', 'Concerto'),
      ('Netflix', 'YouTube'),
      ('Instagram', 'TikTok'),
      ('WhatsApp', 'Telegram'),
      ('PlayStation', 'Xbox'),
      ('Médico', 'Enfermeiro'),
      ('Polícia', 'Segurança'),
      ('Professor', 'Explicador'),
      ('Cozinheiro', 'Empregado de mesa'),
      ('Bombeiro', 'Nadador-salvador'),
      ('Piloto', 'Hospedeira'),
      ('Cabeleireiro', 'Barbeiro'),
      ('Avó', 'Tia'),
      ('Namorado', 'Melhor amigo'),
      ('Vizinho', 'Porteiro'),
      ('Verão', 'Primavera'),
      ('Chuva', 'Neve'),
      ('Sol', 'Lua'),
      ('Aniversário', 'Casamento'),
      ('Natal', 'Páscoa'),
      ('Férias', 'Fim de semana'),
      ('Guitarra', 'Violino'),
      ('Piano', 'Teclado'),
      ('Pirata', 'Viking'),
      ('Vampiro', 'Zombie');
  end if;
end $$;

-- Um contador que só serve para avisar os telemóveis de que algo mudou.
-- Depois de fechar as tabelas, o tempo real deixa de poder ler as tabelas do
-- jogo; passa a ler este número e recarrega o estado pelas funções.
create table if not exists public.inf_ticks (
  id int primary key default 1 check (id = 1),
  n bigint not null default 0
);
insert into public.inf_ticks (id) values (1) on conflict (id) do nothing;
alter table public.inf_ticks enable row level security;
drop policy if exists "ler tick" on public.inf_ticks;
create policy "ler tick" on public.inf_ticks for select using (true);
revoke all on public.inf_ticks from anon, authenticated;
grant select on public.inf_ticks to anon, authenticated;
do $$ begin
  alter publication supabase_realtime add table public.inf_ticks;
exception when duplicate_object then null; end $$;

create or replace function public.inf_tick() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.inf_ticks set n = n + 1 where id = 1;
  return null;
end $$;
revoke execute on function public.inf_tick() from public, anon, authenticated;

drop trigger if exists inf_tick_partidas on public.inf_partidas;
create trigger inf_tick_partidas after insert or update or delete on public.inf_partidas
  for each statement execute function public.inf_tick();
drop trigger if exists inf_tick_jogadores on public.inf_jogadores;
create trigger inf_tick_jogadores after insert or update or delete on public.inf_jogadores
  for each statement execute function public.inf_tick();
drop trigger if exists inf_tick_votos on public.inf_votos;
create trigger inf_tick_votos after insert or update or delete on public.inf_votos
  for each statement execute function public.inf_tick();

-- Compara palavras sem acentos, maiúsculas nem pontuação
create or replace function public.inf_limpo(t text) returns text
language sql immutable as $$
  select regexp_replace(
    lower(translate(coalesce(t, ''),
      'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
      'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn')),
    '[^a-z0-9]', '', 'g');
$$;
revoke execute on function public.inf_limpo(text) from public, anon, authenticated;

-- Ordem das pistas: só quem está em jogo e o Mr. White nunca começa.
-- Sorteia-se quem abre (sem o Mr. White) e depois os outros todos, com ele no meio:
-- se ficasse sempre em último, a ordem dizia quem ele é.
create or replace function public.inf_ordem(p_partida uuid) returns text[]
language sql security definer set search_path = public as $$
  with vivos as materialized (
    select name, papel, random() as r1, random() as r2
    from public.inf_jogadores
    where partida_id = p_partida and vivo
  ), abre as (
    select name from vivos where papel is distinct from 'white' order by r1 limit 1
  )
  select coalesce(array_agg(v.name order by (v.name = a.name) desc, v.r2), '{}'::text[])
  from vivos v left join abre a on true;
$$;
revoke execute on function public.inf_ordem(uuid) from public, anon, authenticated;

-- O estado do jogo, filtrado para quem pergunta
create or replace function public.inf_estado(p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  p public.inf_partidas;
  eu public.inf_jogadores;
  jog jsonb;
  votantes jsonb;
  meu jsonb;
  voto text;
begin
  select * into p from public.inf_partidas order by created_at desc limit 1;
  if not found then return null; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'name', j.name,
           'vivo', j.vivo,
           -- o papel de quem já saiu é público; o dos que estão a jogar não
           'papel', case when p.estado = 'fim' or not j.vivo then j.papel end
         ) order by j.created_at), '[]'::jsonb)
    into jog
    from public.inf_jogadores j where j.partida_id = p.id;

  select coalesce(jsonb_agg(v.eleitor), '[]'::jsonb) into votantes
    from public.inf_votos v where v.partida_id = p.id and v.ronda = p.ronda;

  select * into eu from public.inf_jogadores j where j.partida_id = p.id and j.name = p_name;
  if found then
    select v.alvo into voto from public.inf_votos v
      where v.partida_id = p.id and v.ronda = p.ronda and v.eleitor = p_name;
    meu := jsonb_build_object(
      'vivo', eu.vivo,
      'papel', case when p.estado = 'fim' or eu.papel = 'white' or not eu.vivo then eu.papel end,
      'palavra', case eu.papel when 'white' then null when 'infiltrado' then p.infiltrado else p.civil end,
      'voto', voto
    );
  end if;

  return jsonb_build_object(
    'id', p.id,
    'estado', p.estado,
    'ronda', p.ronda,
    'ordem', to_jsonb(p.ordem),
    'ultimo', p.ultimo,
    'aviso', p.aviso,
    'vencedor', p.vencedor,
    'jogadores', jog,
    'votantes', votantes,
    'meu', meu,
    'civil', case when p.estado = 'fim' then p.civil end,
    'infiltrado', case when p.estado = 'fim' then p.infiltrado end
  );
end $$;

create or replace function public.inf_entrar(p_partida uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_name is null or length(trim(p_name)) = 0 then return; end if;
  if not exists (select 1 from public.inf_partidas where id = p_partida and estado = 'sala') then return; end if;
  insert into public.inf_jogadores (partida_id, name)
  values (p_partida, left(trim(p_name), 40))
  on conflict (partida_id, name) do nothing;
end $$;

create or replace function public.inf_sair(p_partida uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.inf_partidas where id = p_partida and estado = 'sala') then return; end if;
  delete from public.inf_jogadores where partida_id = p_partida and name = p_name;
end $$;

create or replace function public.inf_nova(p_antiga uuid default null, p_manter text[] default '{}')
returns uuid
language plpgsql security definer set search_path = public as $$
declare novo uuid;
begin
  if p_antiga is not null then
    delete from public.inf_partidas where id = p_antiga;
  end if;
  insert into public.inf_partidas default values returning id into novo;
  if p_manter is not null and array_length(p_manter, 1) > 0 then
    insert into public.inf_jogadores (partida_id, name)
      select novo, n from (
        select distinct left(trim(x), 40) as n from unnest(p_manter) x where length(trim(x)) > 0
      ) s
      on conflict (partida_id, name) do nothing;
  end if;
  return novo;
end $$;

create or replace function public.inf_comecar(p_partida uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  n int;
  ninf int;
  nwhite int;
  par public.inf_pares;
  civil_t text;
  inf_t text;
begin
  if not exists (select 1 from public.inf_partidas where id = p_partida and estado = 'sala') then return; end if;
  select count(*) into n from public.inf_jogadores where partida_id = p_partida;
  if n < 4 then return; end if;

  select * into par from public.inf_pares order by random() limit 1;
  if random() < 0.5 then
    civil_t := par.civil; inf_t := par.infiltrado;
  else
    civil_t := par.infiltrado; inf_t := par.civil;
  end if;
  ninf := case when n <= 6 then 1 when n <= 11 then 2 else 3 end;
  nwhite := case when n >= 5 then 1 else 0 end;

  update public.inf_jogadores j set
      vivo = true,
      papel = case when s.r <= ninf then 'infiltrado'
                   when s.r <= ninf + nwhite then 'white'
                   else 'civil' end
    from (select name, row_number() over (order by random()) r
            from public.inf_jogadores where partida_id = p_partida) s
   where j.partida_id = p_partida and j.name = s.name;

  update public.inf_partidas
     set estado = 'jogo', ronda = 1, civil = civil_t, infiltrado = inf_t,
         ordem = public.inf_ordem(p_partida), ultimo = null, aviso = null, vencedor = null
   where id = p_partida;
end $$;

create or replace function public.inf_abrir_voto(p_partida uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.inf_partidas set estado = 'voto', aviso = null
   where id = p_partida and estado = 'jogo'
     and exists (select 1 from public.inf_jogadores
                  where partida_id = p_partida and name = p_name and vivo);
end $$;

create or replace function public.inf_votar(p_partida uuid, p_eleitor text, p_alvo text) returns void
language plpgsql security definer set search_path = public as $$
declare
  p public.inf_partidas;
  vivos int;
  votos int;
  topo text[];
  fora text;
  papel_fora text;
  maus int;
  venc text;
begin
  select * into p from public.inf_partidas where id = p_partida for update;
  if not found or p.estado <> 'voto' then return; end if;

  -- Só vota quem está vivo, e não se vota em si próprio
  if p_eleitor = p_alvo then return; end if;
  if not exists (select 1 from public.inf_jogadores where partida_id = p_partida and name = p_eleitor and vivo) then return; end if;
  if not exists (select 1 from public.inf_jogadores where partida_id = p_partida and name = p_alvo and vivo) then return; end if;

  insert into public.inf_votos (partida_id, ronda, eleitor, alvo)
  values (p_partida, p.ronda, p_eleitor, p_alvo)
  on conflict (partida_id, ronda, eleitor) do nothing;

  select count(*) into vivos from public.inf_jogadores where partida_id = p_partida and vivo;
  select count(*) into votos from public.inf_votos where partida_id = p_partida and ronda = p.ronda;
  if votos < vivos then return; end if;

  with c as (
    select alvo, count(*)::int as n from public.inf_votos
     where partida_id = p_partida and ronda = p.ronda group by alvo
  )
  select array_agg(alvo order by alvo) into topo from c where n = (select max(n) from c);

  -- Empate: ninguém sai
  if array_length(topo, 1) > 1 then
    update public.inf_partidas set
        estado = 'jogo', ronda = p.ronda + 1, ultimo = null,
        ordem = public.inf_ordem(p_partida),
        aviso = case when array_length(topo, 1) > 3 then 'Empate nos votos. Ninguém sai.'
                     else 'Empate entre ' || array_to_string(topo[1:array_length(topo, 1) - 1], ', ')
                          || ' e ' || topo[array_length(topo, 1)] || '. Ninguém sai.' end
     where id = p_partida;
    return;
  end if;

  fora := topo[1];
  select papel into papel_fora from public.inf_jogadores where partida_id = p_partida and name = fora;
  update public.inf_jogadores set vivo = false where partida_id = p_partida and name = fora;

  if papel_fora = 'white' then
    update public.inf_partidas set estado = 'white', ultimo = fora, aviso = null where id = p_partida;
    return;
  end if;

  select count(*) into vivos from public.inf_jogadores where partida_id = p_partida and vivo;
  select count(*) into maus from public.inf_jogadores where partida_id = p_partida and vivo and papel <> 'civil';
  if maus = 0 then
    venc := 'civis';
  elsif vivos - maus <= 1 then
    venc := case when exists (select 1 from public.inf_jogadores
                               where partida_id = p_partida and vivo and papel = 'infiltrado')
                 then 'infiltrados' else 'white' end;
  else
    venc := null;
  end if;

  if venc is not null then
    update public.inf_partidas set estado = 'fim', vencedor = venc, ultimo = fora, aviso = null
     where id = p_partida;
  else
    update public.inf_partidas
       set estado = 'jogo', ronda = p.ronda + 1, ultimo = fora, aviso = null,
           ordem = public.inf_ordem(p_partida)
     where id = p_partida;
  end if;
end $$;

create or replace function public.inf_adivinhar(p_partida uuid, p_name text, p_palpite text) returns void
language plpgsql security definer set search_path = public as $$
declare
  p public.inf_partidas;
  vivos int;
  maus int;
  venc text;
  limpo text;
begin
  select * into p from public.inf_partidas where id = p_partida for update;
  if not found or p.estado <> 'white' or p.ultimo is distinct from p_name then return; end if;

  limpo := public.inf_limpo(p_palpite);

  if limpo <> '' and limpo = public.inf_limpo(p.civil) then
    update public.inf_partidas
       set estado = 'fim', vencedor = 'white', aviso = 'O Mr. White adivinhou: ' || p.civil
     where id = p_partida;
    return;
  end if;

  select count(*) into vivos from public.inf_jogadores where partida_id = p_partida and vivo;
  select count(*) into maus from public.inf_jogadores where partida_id = p_partida and vivo and papel <> 'civil';
  if maus = 0 then
    venc := 'civis';
  elsif vivos - maus <= 1 then
    venc := case when exists (select 1 from public.inf_jogadores
                               where partida_id = p_partida and vivo and papel = 'infiltrado')
                 then 'infiltrados' else 'white' end;
  else
    venc := null;
  end if;

  if venc is not null then
    update public.inf_partidas
       set estado = 'fim', vencedor = venc,
           aviso = 'O Mr. White disse "' || left(coalesce(p_palpite, ''), 40) || '" e falhou.'
     where id = p_partida;
  else
    update public.inf_partidas
       set estado = 'jogo', ronda = p.ronda + 1, ordem = public.inf_ordem(p_partida),
           aviso = 'O Mr. White disse "' || left(coalesce(p_palpite, ''), 40) || '" e falhou.'
     where id = p_partida;
  end if;
end $$;

grant execute on function public.inf_estado(text) to anon, authenticated;
grant execute on function public.inf_entrar(uuid, text) to anon, authenticated;
grant execute on function public.inf_sair(uuid, text) to anon, authenticated;
grant execute on function public.inf_nova(uuid, text[]) to anon, authenticated;
grant execute on function public.inf_comecar(uuid) to anon, authenticated;
grant execute on function public.inf_abrir_voto(uuid, text) to anon, authenticated;
grant execute on function public.inf_votar(uuid, text, text) to anon, authenticated;
grant execute on function public.inf_adivinhar(uuid, text, text) to anon, authenticated;
