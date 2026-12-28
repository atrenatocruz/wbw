-- ATENCAO: nao correr no projeto de producao (cria partidas de teste).
-- Para uma base local, depois de schema.sql e das migracoes.
\set ON_ERROR_STOP on
do $$
declare n int;
begin
  update public.premios_fase set revelados = 0 where id = 1;
  n := public.revelar_premio();
  assert n = 1, 'primeira revelacao devia dar 1, e deu ' || n;
  n := public.revelar_premio();
  assert n = 2, 'segunda devia dar 2, e deu ' || n;
  update public.premios_fase set revelados = 20 where id = 1;
  n := public.revelar_premio();
  assert n = 20, 'nao pode passar de 20, e deu ' || n;
  -- a app (anon) tem de poder revelar
  set local role anon;
  update public.premios_fase set revelados = 0 where id = 1;
  n := public.revelar_premio();
  reset role;
  assert n = 1, 'anon devia conseguir revelar, e deu ' || coalesce(n::text, 'nulo');
  raise notice 'OK: premios (revelar_premio)';
end $$;
