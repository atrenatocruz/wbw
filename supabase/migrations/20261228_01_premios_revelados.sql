-- Revelação dos prémios partilhada por todos os telemóveis.
-- Corre isto no SQL Editor do Supabase. É só uma coluna e uma função: não estraga
-- a app que está no ar (a versão antiga continua a funcionar como antes).
alter table public.premios_fase add column if not exists revelados int not null default 0;

-- Avança um prémio de cada vez e devolve quantos já foram revelados.
-- Assim o número fica na base de dados e todos os telemóveis veem o mesmo.
create or replace function public.revelar_premio() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.premios_fase
     set revelados = least(coalesce(revelados, 0) + 1, 20)
   where id = 1
  returning revelados into n;
  return coalesce(n, 0);
end $$;

grant execute on function public.revelar_premio() to anon, authenticated;
