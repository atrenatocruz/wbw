-- ATENCAO: nao correr no projeto de producao (cria partidas de teste).
-- Corre depois da migracao 04, numa base local.
do $$
declare
  a uuid;
  pal text;
  vistas text[] := '{}';
  total int;
begin
  -- quem cria fica dono e dentro da sala
  a := public.inf_nova(null, '{}', 'Ana');
  assert public.inf_estado('Ana')->>'dono' = 'Ana', 'a Ana devia ser a dona';
  assert (public.inf_estado('Ana')->'meu') <> 'null'::jsonb, 'quem cria devia ficar na sala';
  perform public.inf_entrar(a, n) from unnest(array['Beto', 'Carla', 'Duarte', 'Eva']) n;

  -- so a dona comeca
  perform public.inf_comecar(a, 'Beto');
  perform public.inf_comecar(a);
  assert (select estado from public.inf_partidas where id = a) = 'sala', 'so a dona pode comecar';
  perform public.inf_comecar(a, 'Ana');
  assert (select estado from public.inf_partidas where id = a) = 'jogo', 'a dona devia conseguir comecar';

  -- so a dona abre a votacao, mesmo expulsa
  perform public.inf_abrir_voto(a, 'Beto');
  assert (select estado from public.inf_partidas where id = a) = 'jogo', 'so a dona abre a votacao';
  update public.inf_jogadores set vivo = false where partida_id = a and name = 'Ana';
  perform public.inf_abrir_voto(a, 'Ana');
  assert (select estado from public.inf_partidas where id = a) = 'voto', 'a dona expulsa continua a mandar';

  -- a dona sai da sala: passa para outra pessoa; sala vazia passa para quem entra
  a := public.inf_nova(a, '{}', 'Ana');
  perform public.inf_entrar(a, 'Beto');
  perform public.inf_sair(a, 'Ana');
  assert (select dono from public.inf_partidas where id = a) = 'Beto', 'a sala devia passar para o Beto';
  perform public.inf_sair(a, 'Beto');
  perform public.inf_entrar(a, 'Carla');
  assert (select dono from public.inf_partidas where id = a) = 'Carla', 'a sala vazia devia passar para a Carla';

  -- app antiga: sem dono, qualquer um comeca
  a := public.inf_nova(a, array['Ana', 'Beto', 'Carla', 'Duarte']);
  perform public.inf_comecar(a);
  assert (select estado from public.inf_partidas where id = a) = 'jogo', 'sem dono qualquer um comeca';

  -- nenhum par se repete ate sairem todos
  update public.inf_pares set usado_em = null;
  select count(*) into total from public.inf_pares;
  for i in 1..total loop
    a := public.inf_nova(a, array['Ana', 'Beto', 'Carla', 'Duarte'], 'Ana');
    perform public.inf_comecar(a, 'Ana');
    select least(civil, infiltrado) || '|' || greatest(civil, infiltrado) into pal from public.inf_partidas where id = a;
    assert not pal = any(vistas), 'repetiu ' || pal || ' ao jogo ' || i;
    vistas := vistas || pal;
  end loop;

  -- uma partida esquecida deixa de trancar o jogo
  delete from public.inf_partidas where id <> a;
  update public.inf_partidas set created_at = now() - interval '4 hours' where id = a;
  assert public.inf_estado('Ana') is null, 'uma partida com 4 horas ja nao conta';
  raise notice 'dono, palavras sem repetir e partida esquecida: ok (% pares)', total;
end $$;
