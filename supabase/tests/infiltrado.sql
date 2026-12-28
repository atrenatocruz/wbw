-- ATENCAO: nao correr no projeto de producao (cria partidas de teste).
-- Para uma base local, depois de schema.sql e das migracoes.
-- Teste do Infiltrado contra um Postgres normal (não é para correr no Supabase).
-- Corre depois de schema.sql e das migrações. Falha com ASSERT se algo estiver mal.

\set ON_ERROR_STOP on

-- ===== A: começar uma partida =====
do $$
declare
  p public.inf_partidas;
  n int;
  e jsonb;
  r text;
begin
  perform public.inf_nova(null, array['Ana', 'Beto', 'Carla', 'Duarte', 'Eva']);
  select * into p from public.inf_partidas order by created_at desc limit 1;

  -- com 5 jogadores: 1 infiltrado, 1 Mr. White, 3 civis
  perform public.inf_comecar(p.id);
  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'jogo', 'estado devia ser jogo, e veio ' || p.estado;
  assert array_length(p.ordem, 1) = 5, 'a ordem devia ter 5 nomes';
  select count(*) into n from public.inf_jogadores where partida_id = p.id and papel = 'infiltrado';
  assert n = 1, 'devia haver 1 infiltrado, e ha ' || n;
  select count(*) into n from public.inf_jogadores where partida_id = p.id and papel = 'white';
  assert n = 1, 'devia haver 1 Mr. White, e ha ' || n;
  select count(*) into n from public.inf_jogadores where partida_id = p.id and papel = 'civil';
  assert n = 3, 'deviam haver 3 civis, e ha ' || n;
  assert p.civil <> p.infiltrado, 'as duas palavras tem de ser diferentes';
  assert (select papel from public.inf_jogadores where partida_id = p.id and name = p.ordem[1]) <> 'white',
    'o Mr. White nunca pode ser o primeiro a dar pista';

  -- o que cada telemóvel recebe
  e := public.inf_estado('Ana');
  assert not exists (
    select 1 from jsonb_array_elements(e->'jogadores') j
     where j->>'papel' is not null and j->>'papel' <> 'white'
  ), 'os papeis dos outros nao podem ir no estado (so o Mr. White)';
  assert (e->>'civil') is null, 'a palavra dos civis nao pode ir no estado';
  assert (e->>'infiltrado') is null, 'a palavra dos infiltrados nao pode ir no estado';
  assert (e->'meu'->>'palavra') is not null, 'a minha palavra tem de aparecer';
  assert (e->'meu'->>'papel') is null or (e->'meu'->>'papel') = 'white',
    'so o Mr. White sabe o seu papel antes do fim';
  assert public.inf_estado('Ninguem') ->> 'estado' = 'jogo', 'quem nao joga tambem ve o estado';
  assert (public.inf_estado('Ninguem') -> 'meu') = 'null'::jsonb, 'quem nao joga nao tem palavra';
  raise notice 'A ok: partida criada, papeis sorteados, nada revelado';
end $$;

-- ===== B: votar todos no Mr. White, ele falha e o jogo continua =====
do $$
declare
  p public.inf_partidas;
  branco text;
  outro text;
  r record;
  e jsonb;
  quantos int;
begin
  select * into p from public.inf_partidas order by created_at desc limit 1;
  select name into branco from public.inf_jogadores where partida_id = p.id and papel = 'white';
  select name into outro from public.inf_jogadores where partida_id = p.id and name <> branco and vivo limit 1;

  -- ninguém pode votar em si próprio
  perform public.inf_abrir_voto(p.id, 'Ana');
  perform public.inf_votar(p.id, branco, branco);
  select count(*) into quantos from public.inf_votos where partida_id = p.id and ronda = p.ronda;
  assert quantos = 0, 'votar em si proprio nao devia contar';

  for r in select name from public.inf_jogadores where partida_id = p.id and vivo loop
    if r.name = branco then
      perform public.inf_votar(p.id, r.name, outro);
    else
      perform public.inf_votar(p.id, r.name, branco);
    end if;
  end loop;

  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'white', 'com todos a votar no Mr. White o estado devia ser white, e veio ' || p.estado;
  assert p.ultimo = branco, 'o expulso devia ser o Mr. White';

  -- o Mr. White falha
  perform public.inf_adivinhar(p.id, branco, 'palavra errada');
  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'jogo', 'depois de falhar o jogo continua, e veio ' || p.estado;
  assert p.ronda = 2, 'devia estar na ronda 2, e esta na ' || p.ronda;
  assert p.aviso like '%falhou%', 'devia avisar que falhou';
  e := public.inf_estado('Ana');
  assert jsonb_array_length(e->'votantes') = 0, 'os votos da ronda nova comecam vazios';
  raise notice 'B ok: expulsao do Mr. White e falhanço';
end $$;

-- ===== C: empate não expulsa ninguém =====
do $$
declare
  p public.inf_partidas;
  vivos text[];
  r record;
  e jsonb;
  quantos int;
begin
  select * into p from public.inf_partidas order by created_at desc limit 1;
  select array_agg(name) into vivos from public.inf_jogadores where partida_id = p.id and vivo;
  assert array_length(vivos, 1) = 4, 'deviam estar 4 vivos';

  perform public.inf_abrir_voto(p.id, vivos[1]);
  -- 2 votos em cada
  perform public.inf_votar(p.id, vivos[1], vivos[3]);
  perform public.inf_votar(p.id, vivos[2], vivos[4]);
  perform public.inf_votar(p.id, vivos[3], vivos[1]);
  perform public.inf_votar(p.id, vivos[4], vivos[2]);

  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'jogo', 'com empate o jogo continua';
  assert p.ronda = 3, 'devia passar para a ronda 3, e esta na ' || p.ronda;
  assert p.aviso like 'Empate%', 'devia avisar do empate, e veio: ' || coalesce(p.aviso, '(nada)');
  assert p.ultimo is null, 'num empate ninguem sai';
  select count(*) into quantos from public.inf_jogadores where partida_id = p.id and vivo;
  assert quantos = 4, 'num empate ficam os 4';
  raise notice 'C ok: empate';
end $$;

-- ===== D: expulsar civis até os infiltrados ganharem =====
do $$
declare
  p public.inf_partidas;
  alvo text;
  r record;
  e jsonb;
  mortos int;
begin
  -- com 4 vivos (2 civis, 1 infiltrado, 1 Mr. White expulso) expulsar 2 civis dá a vitória
  for i in 1..2 loop
    select * into p from public.inf_partidas order by created_at desc limit 1;
    exit when p.estado <> 'jogo';
    select name into alvo from public.inf_jogadores
     where partida_id = p.id and vivo and papel = 'civil' limit 1;
    exit when alvo is null;
    perform public.inf_abrir_voto(p.id, alvo);
    for r in select name from public.inf_jogadores where partida_id = p.id and vivo loop
      if r.name = alvo then
        perform public.inf_votar(p.id, r.name, (select name from public.inf_jogadores
          where partida_id = p.id and vivo and name <> alvo limit 1));
      else
        perform public.inf_votar(p.id, r.name, alvo);
      end if;
    end loop;
  end loop;

  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'fim', 'o jogo devia ter acabado, e veio ' || p.estado;
  assert p.vencedor = 'infiltrados', 'os infiltrados deviam ganhar, e veio ' || coalesce(p.vencedor, '(nada)');
  e := public.inf_estado('Ana');
  assert (e->>'civil') is not null and (e->>'infiltrado') is not null, 'no fim as palavras sao reveladas';
  assert (e->'jogadores'->0->>'papel') is not null, 'no fim os papeis sao revelados';
  raise notice 'D ok: vitoria dos infiltrados e revelacao no fim';
end $$;

-- ===== E: jogo novo, os civis ganham =====
do $$
declare
  p public.inf_partidas;
  alvo text;
  r record;
  branco text;
  e jsonb;
begin
  perform public.inf_nova((select id from public.inf_partidas order by created_at desc limit 1),
                          array['Ana', 'Beto', 'Carla', 'Duarte', 'Eva']);
  select * into p from public.inf_partidas order by created_at desc limit 1;
  perform public.inf_comecar(p.id);

  -- 1. expulsar o infiltrado
  select name into alvo from public.inf_jogadores where partida_id = p.id and papel = 'infiltrado';
  perform public.inf_abrir_voto(p.id, alvo);
  for r in select name from public.inf_jogadores where partida_id = p.id and vivo loop
    if r.name = alvo then
      perform public.inf_votar(p.id, r.name, (select name from public.inf_jogadores
        where partida_id = p.id and vivo and name <> alvo limit 1));
    else
      perform public.inf_votar(p.id, r.name, alvo);
    end if;
  end loop;
  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'jogo', 'ainda ha o Mr. White, o jogo continua';
  -- o papel de quem saiu passa a ser publico
  e := public.inf_estado('Ana');
  assert exists (select 1 from jsonb_array_elements(e->'jogadores') j
                  where j->>'name' = alvo and j->>'papel' = 'infiltrado'),
    'o papel de quem foi expulso tem de aparecer';
  -- e os que continuam a jogar continuam escondidos
  assert not exists (select 1 from jsonb_array_elements(e->'jogadores') j
                      where (j->>'vivo')::boolean and j->>'papel' is not null and j->>'papel' <> 'white'),
    'quem continua a jogar nao pode revelar o papel';

  -- 2. expulsar o Mr. White e ele falha
  select name into branco from public.inf_jogadores where partida_id = p.id and papel = 'white';
  perform public.inf_abrir_voto(p.id, branco);
  for r in select name from public.inf_jogadores where partida_id = p.id and vivo loop
    if r.name = branco then
      perform public.inf_votar(p.id, r.name, (select name from public.inf_jogadores
        where partida_id = p.id and vivo and name <> branco limit 1));
    else
      perform public.inf_votar(p.id, r.name, branco);
    end if;
  end loop;
  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'white', 'devia estar a espera do palpite do Mr. White';
  perform public.inf_adivinhar(p.id, branco, 'outra coisa');
  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'fim', 'sem infiltrados o jogo acaba, e veio ' || p.estado;
  assert p.vencedor = 'civis', 'os civis deviam ganhar, e veio ' || coalesce(p.vencedor, '(nada)');
  raise notice 'E ok: vitoria dos civis';
end $$;

-- ===== F: o Mr. White acerta =====
do $$
declare
  p public.inf_partidas;
  branco text;
  r record;
  palavra text;
begin
  perform public.inf_nova((select id from public.inf_partidas order by created_at desc limit 1),
                          array['Ana', 'Beto', 'Carla', 'Duarte', 'Eva']);
  select * into p from public.inf_partidas order by created_at desc limit 1;
  perform public.inf_comecar(p.id);

  select name into branco from public.inf_jogadores where partida_id = p.id and papel = 'white';
  perform public.inf_abrir_voto(p.id, branco);
  for r in select name from public.inf_jogadores where partida_id = p.id and vivo loop
    if r.name = branco then
      perform public.inf_votar(p.id, r.name, (select name from public.inf_jogadores
        where partida_id = p.id and vivo and name <> branco limit 1));
    else
      perform public.inf_votar(p.id, r.name, branco);
    end if;
  end loop;

  select part.civil into palavra from public.inf_partidas part where part.id = p.id;
  -- com acentos e maiúsculas à mistura, tem de contar como certo
  perform public.inf_adivinhar(p.id, branco, upper(palavra) || '!');
  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'fim', 'devia acabar';
  assert p.vencedor = 'white', 'o Mr. White devia ganhar, e veio ' || coalesce(p.vencedor, '(nada)');
  raise notice 'F ok: Mr. White acerta (com acentos e pontuacao)';
end $$;

-- ===== G: entrar e sair da sala =====
do $$
declare
  p public.inf_partidas;
  n int;
begin
  perform public.inf_nova(null, array['Ana', 'Beto']);
  select * into p from public.inf_partidas order by created_at desc limit 1;
  perform public.inf_entrar(p.id, '  Carla  ');
  select count(*) into n from public.inf_jogadores where partida_id = p.id;
  assert n = 3, 'deviam estar 3 na sala, e estao ' || n;
  perform public.inf_entrar(p.id, 'Carla');
  select count(*) into n from public.inf_jogadores where partida_id = p.id;
  assert n = 3, 'entrar duas vezes nao pode duplicar';
  perform public.inf_sair(p.id, 'Beto');
  select count(*) into n from public.inf_jogadores where partida_id = p.id;
  assert n = 2, 'deviam ficar 2 na sala, e ficaram ' || n;

  -- com 2 nao se comeca
  perform public.inf_comecar(p.id);
  select * into p from public.inf_partidas where id = p.id;
  assert p.estado = 'sala', 'com 2 pessoas o jogo nao pode comecar';
  raise notice 'G ok: entrar, sair e minimo de jogadores';
end $$;

-- ===== H: os avisos em tempo real mexem =====
do $$
declare
  antes bigint;
  depois bigint;
begin
  select n into antes from public.inf_ticks where id = 1;
  perform public.inf_entrar((select id from public.inf_partidas order by created_at desc limit 1), 'Duarte');
  select n into depois from public.inf_ticks where id = 1;
  assert depois > antes, 'o contador dos avisos devia subir quando entra alguem';
  raise notice 'H ok: contador de avisos em tempo real (%)', depois;
end $$;

select 'TODOS OS TESTES PASSARAM' as resultado;
