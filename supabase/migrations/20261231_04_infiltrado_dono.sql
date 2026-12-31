-- Infiltrado: quem cria a sala é quem manda, e as palavras deixam de se repetir.
--
-- Corre depois da 02 e ANTES de publicar a app nova. A app que está no ar continua a
-- funcionar: não diz quem é o dono, e numa sala sem dono qualquer jogador avança.

alter table public.inf_partidas add column if not exists dono text;
alter table public.inf_pares add column if not exists usado_em timestamptz;

-- Os pares das partidas que ainda existem contam como já usados
update public.inf_pares x set usado_em = p.created_at
  from public.inf_partidas p
 where x.usado_em is null
   and ((x.civil = p.civil and x.infiltrado = p.infiltrado) or (x.civil = p.infiltrado and x.infiltrado = p.civil));

insert into public.inf_pares (civil, infiltrado)
select n.a, n.b from (values
  ('Ressaca', 'Gripe'),
  ('Bêbedo', 'Apaixonado'),
  ('Ex', 'Stalker'),
  ('Sogra', 'Chefe'),
  ('Crush', 'Melhor amigo'),
  ('Ghosting', 'Vácuo no WhatsApp'),
  ('Nude', 'Selfie no ginásio'),
  ('Tinder', 'Entrevista de emprego'),
  ('Primeiro encontro', 'Consulta no dentista'),
  ('Casamento', 'Funeral'),
  ('Lua de mel', 'Viagem de finalistas'),
  ('Divórcio', 'Mudança de casa'),
  ('Shot de tequila', 'Xarope para a tosse'),
  ('Vinho da casa', 'Vinagre'),
  ('Mines', 'Penálti'),
  ('Gin tónico', 'Água com gás'),
  ('Imperial', 'Panaché'),
  ('Bagaço', 'Álcool etílico'),
  ('Vomitar', 'Espirrar'),
  ('Arroto', 'Soluço'),
  ('Peido', 'Elevador'),
  ('Chulé', 'Queijo da serra'),
  ('Sovaco', 'Virilha'),
  ('Cueca', 'Biquíni'),
  ('Fio dental', 'Tanga'),
  ('Meias brancas com chinelos', 'Crocs'),
  ('Pijama', 'Fato de treino'),
  ('Papel higiénico', 'Guardanapo'),
  ('Sanita', 'Trono'),
  ('Bidé', 'Lava-loiça'),
  ('Desentupidor', 'Microfone'),
  ('Fralda', 'Penso rápido'),
  ('Preservativo', 'Balão'),
  ('Algemas', 'Pulseira de festival'),
  ('Chicote', 'Mata-moscas'),
  ('Massagem', 'Cócegas'),
  ('Beijo na boca', 'Respiração boca a boca'),
  ('Chupão', 'Picada de mosquito'),
  ('Striptease', 'Provador de loja'),
  ('Praia de nudismo', 'Balneário'),
  ('Twerk', 'Agachamentos'),
  ('Kizomba', 'Abraço'),
  ('Dançar bêbedo', 'Aula de zumba'),
  ('Karaoke bêbedo', 'Cantar no duche'),
  ('DJ', 'Tio com a coluna'),
  ('Dança do pintainho', 'Macarena'),
  ('Pimba', 'Reggaeton'),
  ('Quim Barreiros', 'Emanuel'),
  ('Tony Carreira', 'Toy'),
  ('Cristina Ferreira', 'Manuel Luís Goucha'),
  ('Cristiano Ronaldo', 'Messi'),
  ('José Mourinho', 'Jorge Jesus'),
  ('Gordon Ramsay', 'Ljubomir Stanisic'),
  ('Casa dos Segredos', 'Big Brother'),
  ('Preço Certo', 'Roda da Sorte'),
  ('Shrek', 'Hulk'),
  ('Barbie', 'Ken'),
  ('Batman', 'Homem-Aranha'),
  ('Harry Potter', 'Gandalf'),
  ('Darth Vader', 'Voldemort'),
  ('Pai Natal', 'Avô'),
  ('Fada dos dentes', 'Coelhinho da Páscoa'),
  ('Unicórnio', 'Rinoceronte'),
  ('Extraterrestre', 'Turista inglês'),
  ('Fantasma', 'Vizinho de cima'),
  ('Bruxa', 'Sogra'),
  ('Múmia', 'Pessoa engessada'),
  ('Palhaço', 'Mimo'),
  ('Político', 'Vendedor de carros usados'),
  ('Padre', 'DJ'),
  ('Freira', 'Pinguim'),
  ('Segurança da discoteca', 'Gorila'),
  ('Taxista', 'Comentador de futebol'),
  ('Árbitro', 'Polícia de trânsito'),
  ('Personal trainer', 'Torturador'),
  ('Dentista', 'Canalizador'),
  ('Ginecologista', 'Mecânico'),
  ('Reunião de trabalho', 'Missa'),
  ('Segunda-feira', 'Ida às Finanças'),
  ('IRS', 'Teste de matemática'),
  ('Multa', 'Conta da luz'),
  ('Fila do Lidl', 'Trânsito na A5'),
  ('Ikea', 'Labirinto'),
  ('Feira', 'Outlet'),
  ('Loja do chinês', 'Leroy Merlin'),
  ('Raspadinha', 'Euromilhões'),
  ('Karma', 'Azar'),
  ('Sesta', 'Desmaio'),
  ('Ressonar', 'Motosserra'),
  ('Dormir de conchinha', 'Luta livre'),
  ('Sonâmbulo', 'Zombie'),
  ('Despertador', 'Alarme de incêndio'),
  ('Bebé a chorar', 'Gato no cio'),
  ('Barata', 'Rato'),
  ('Mosquito', 'Ex'),
  ('Melga', 'Colega chato'),
  ('Pombo', 'Rato com asas'),
  ('Preguiça', 'Koala'),
  ('Lama', 'Camelo'),
  ('Chihuahua', 'Ratazana'),
  ('Caracóis', 'Amêijoas'),
  ('Tremoços', 'Azeitonas'),
  ('Kebab às 5 da manhã', 'McDonald''s'),
  ('Cachorro-quente', 'Salsicha'),
  ('Banana', 'Pepino'),
  ('Beringela', 'Curgete'),
  ('Pêssego', 'Melancia'),
  ('Ovo cozido', 'Careca'),
  ('Ananás na pizza', 'Ketchup na massa'),
  ('Leite antes dos cereais', 'Sandes de batata frita'),
  ('Alho', 'Cebola'),
  ('Picante', 'Pasta de dentes'),
  ('Comida da avó', 'Buffet'),
  ('Marmita', 'Comida de avião'),
  ('Dieta', 'Greve de fome'),
  ('Ginásio em janeiro', 'Aulas de inglês'),
  ('Bigode', 'Sobrancelhas'),
  ('Peruca', 'Gato'),
  ('Depilação a cera', 'Tatuagem'),
  ('Botox', 'Picada de abelha'),
  ('Bronzeado', 'Escaldão'),
  ('Unhas de gel', 'Garras'),
  ('Perfume', 'Ambientador'),
  ('Bafo', 'Esgoto'),
  ('Selfie', 'Foto do passe'),
  ('Áudio de 5 minutos', 'Podcast'),
  ('Grupo da família', 'Grupo do condomínio'),
  ('Password', 'Desculpa'),
  ('Wi-Fi', 'Oxigénio'),
  ('ChatGPT', 'Amigo que sabe tudo'),
  ('Siri', 'GPS'),
  ('Karaté', 'Bater em mosquitos'),
  ('Curling', 'Varrer'),
  ('Golfe', 'Minigolfe'),
  ('Matraquilhos', 'Pingue-pongue'),
  ('Twister', 'Kamasutra'),
  ('Verdade ou consequência', 'Interrogatório da polícia'),
  ('Jogo do lencinho', 'Escondidas'),
  ('Piscina de bolas', 'Jacuzzi'),
  ('Montanha-russa', 'Uber com pressa'),
  ('Parque de campismo', 'Festival de verão'),
  ('Despedida de solteiro', 'Rusga'),
  ('Sauna', 'Metro em agosto'),
  ('Tuk-tuk', 'Carrinho de golfe'),
  ('Trator', 'Tanque de guerra'),
  ('Carrinho de compras', 'Carrinho de bebé')
) n(a, b)
where not exists (select 1 from public.inf_pares x where x.civil = n.a and x.infiltrado = n.b);

-- Estas duas ganham um parâmetro; a versão antiga sai para não haver duas iguais
drop function if exists public.inf_nova(uuid, text[]);
drop function if exists public.inf_comecar(uuid);

create or replace function public.inf_nova(p_antiga uuid default null, p_manter text[] default '{}', p_dono text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  novo uuid;
  quem text := nullif(left(trim(coalesce(p_dono, '')), 40), '');
begin
  if p_antiga is not null then
    delete from public.inf_partidas where id = p_antiga;
  end if;
  insert into public.inf_partidas (dono) values (quem) returning id into novo;
  -- quem cria a sala fica logo dentro
  if quem is not null then
    insert into public.inf_jogadores (partida_id, name) values (novo, quem);
  end if;
  if p_manter is not null and array_length(p_manter, 1) > 0 then
    insert into public.inf_jogadores (partida_id, name)
      select novo, n from (
        select distinct left(trim(x), 40) as n from unnest(p_manter) x where length(trim(x)) > 0
      ) s
      on conflict (partida_id, name) do nothing;
  end if;
  return novo;
end $$;

create or replace function public.inf_comecar(p_partida uuid, p_name text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  n int;
  ninf int;
  nwhite int;
  par public.inf_pares;
  civil_t text;
  inf_t text;
begin
  if not exists (select 1 from public.inf_partidas where id = p_partida and estado = 'sala'
                   and (dono is null or dono = p_name)) then return; end if;
  select count(*) into n from public.inf_jogadores where partida_id = p_partida;
  if n < 4 then return; end if;

  -- primeiro os pares que ainda não saíram; quando acabarem, os que saíram há mais tempo
  select * into par from public.inf_pares order by usado_em nulls first, random() limit 1 for update;
  update public.inf_pares set usado_em = clock_timestamp() where id = par.id;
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
     -- o dono abre a votação mesmo depois de ser expulso
     and (dono = p_name or (dono is null and exists (
           select 1 from public.inf_jogadores
            where partida_id = p_partida and name = p_name and vivo)));
end $$;

create or replace function public.inf_entrar(p_partida uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_name is null or length(trim(p_name)) = 0 then return; end if;
  if not exists (select 1 from public.inf_partidas where id = p_partida and estado = 'sala') then return; end if;
  -- sala que ficou vazia: passa a ser de quem entra
  update public.inf_partidas set dono = left(trim(p_name), 40)
   where id = p_partida and dono is not null
     and not exists (select 1 from public.inf_jogadores where partida_id = p_partida);
  insert into public.inf_jogadores (partida_id, name)
  values (p_partida, left(trim(p_name), 40))
  on conflict (partida_id, name) do nothing;
end $$;

create or replace function public.inf_sair(p_partida uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.inf_partidas where id = p_partida and estado = 'sala') then return; end if;
  delete from public.inf_jogadores where partida_id = p_partida and name = p_name;
  -- se saiu o dono, a sala passa para quem entrou a seguir
  update public.inf_partidas p set dono = j.name
    from (select name from public.inf_jogadores where partida_id = p_partida order by created_at, name limit 1) j
   where p.id = p_partida and p.dono = p_name;
end $$;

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
  select * into p from public.inf_partidas
   -- uma partida esquecida a meio não tranca o jogo para sempre
   where created_at > now() - interval '3 hours'
   order by created_at desc limit 1;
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
    'dono', p.dono,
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

grant execute on function public.inf_nova(uuid, text[], text) to anon, authenticated;
grant execute on function public.inf_comecar(uuid, text) to anon, authenticated;
