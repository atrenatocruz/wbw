-- Fecha o acesso direto às tabelas do Infiltrado.
--
-- Corre isto SÓ DEPOIS de a versão nova da app estar publicada e testada.
-- A partir daqui, a app só consegue ler o jogo pelas funções inf_* (que devolvem
-- apenas o que é de quem pergunta). A app antiga deixaria de funcionar.
--
-- Antes disto, confirma que a versão nova está no ar e que o Infiltrado abre.

drop policy if exists "ler inf partidas" on public.inf_partidas;
drop policy if exists "nova inf partida" on public.inf_partidas;
drop policy if exists "mudar inf partida" on public.inf_partidas;
drop policy if exists "apagar inf partida" on public.inf_partidas;
drop policy if exists "ler inf jogadores" on public.inf_jogadores;
drop policy if exists "entrar inf" on public.inf_jogadores;
drop policy if exists "mudar inf jogador" on public.inf_jogadores;
drop policy if exists "sair inf" on public.inf_jogadores;
drop policy if exists "ler inf votos" on public.inf_votos;
drop policy if exists "votar inf" on public.inf_votos;

revoke all on public.inf_partidas, public.inf_jogadores, public.inf_votos from anon, authenticated;

-- Deve devolver 0 linhas:
select tablename, policyname
  from pg_policies
 where schemaname = 'public'
   and tablename in ('inf_partidas', 'inf_jogadores', 'inf_votos');
