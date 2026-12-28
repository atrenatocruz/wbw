-- ATENCAO: nao correr no projeto de producao (cria partidas de teste).
-- Para uma base local, depois de schema.sql e das migracoes.
\set ON_ERROR_STOP on
-- depois de fechar as tabelas, a app (anon) tem de continuar a jogar pelas funções
select public.inf_nova(null, array['Ana','Beto','Carla','Duarte','Eva']);
select public.inf_comecar((select id from public.inf_partidas order by created_at desc limit 1));

do $$
declare e jsonb; n int; tick bigint; p public.inf_partidas;
begin
  select * into p from public.inf_partidas order by created_at desc limit 1;
  set local role anon;
  e := public.inf_estado('Ana');
  assert e->>'estado' = 'jogo', 'anon tem de ver o estado pelas funcoes';
  assert (e->'meu'->>'palavra') is not null, 'anon tem de ver a sua palavra';
  assert (e->>'civil') is null, 'anon nao pode ver a palavra dos civis';
  reset role;

  -- leitura direta das tabelas: fechada
  begin
    set local role anon;
    select count(*) into n from public.inf_partidas;
    reset role;
    raise exception 'anon conseguiu ler inf_partidas diretamente';
  exception when insufficient_privilege then
    reset role;
    raise notice 'OK: leitura direta de inf_partidas recusada';
  end;

  begin
    set local role anon;
    select count(*) into n from public.inf_votos;
    reset role;
    raise exception 'anon conseguiu ler inf_votos diretamente';
  exception when insufficient_privilege then
    reset role;
    raise notice 'OK: leitura direta de inf_votos recusada';
  end;

  begin
    set local role anon;
    select count(*) into n from public.inf_jogadores;
    reset role;
    raise exception 'anon conseguiu ler inf_jogadores diretamente';
  exception when insufficient_privilege then
    reset role;
    raise notice 'OK: leitura direta de inf_jogadores recusada';
  end;

  -- e continua a conseguir votar
  set local role anon;
  perform public.inf_abrir_voto(p.id, 'Ana');
  perform public.inf_votar(p.id, 'Ana', 'Beto');
  reset role;
  select count(*) into n from public.inf_votos where partida_id = p.id and eleitor = 'Ana';
  assert n = 1, 'anon tem de conseguir votar pela funcao';
  raise notice 'OK: votar pela funcao continua a funcionar';

  -- o contador em tempo real continua legivel
  set local role anon;
  select t.n into tick from public.inf_ticks t where t.id = 1;
  reset role;
  assert tick > 0, 'anon tem de ler o contador dos avisos';
  raise notice 'OK: contador de avisos legivel (%)', tick;

  -- e as funcoes internas ficam fechadas
  begin
    set local role anon;
    perform public.inf_ordem(p.id);
    reset role;
    raise exception 'anon conseguiu chamar inf_ordem';
  exception when insufficient_privilege then
    reset role;
    raise notice 'OK: inf_ordem fechada ao anon';
  end;
end $$;
select 'FECHO OK' as resultado;
