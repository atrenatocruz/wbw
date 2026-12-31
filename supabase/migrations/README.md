# Migrações

Corre estes ficheiros no SQL Editor do Supabase, **por esta ordem**.

1. **`20261228_01_premios_revelados.sql`** — coluna `premios_fase.revelados` e a função
   `revelar_premio()`, para o botão "Revelar" dos Prémios aparecer em todos os telemóveis
   ao mesmo tempo. Pode ser corrida antes de publicares a app: a versão que está no ar
   continua a funcionar como antes.

2. **`20261228_02_infiltrado_rpc.sql`** — tabela `inf_pares` (os pares de palavras, que
   antes só existiam no código), tabela `inf_ticks` (o aviso de "mudou alguma coisa" para
   o tempo real) e as funções `inf_*`. Também só acrescenta: pode ser corrida antes de
   publicares. **A app nova precisa desta migração para o Infiltrado abrir**; sem ela o
   jogo diz "Falta correr a migração do Infiltrado no Supabase."

3. **`20261228_03_infiltrado_fechar.sql`** — **só depois** de a versão nova estar publicada
   e de teres aberto o Infiltrado uma vez. Fecha a leitura direta das tabelas
   `inf_partidas`, `inf_jogadores` e `inf_votos`; a partir daí as palavras, os papéis e os
   votos só saem pelas funções, e a app antiga deixaria de conseguir jogar.

4. **`20261231_04_infiltrado_dono.sql`** — quem cria a sala é o único que avança as rondas,
   mais pares de palavras e nenhum se repete até saírem todos. Corre depois da `02` e antes
   de publicares; não depende da `03`.

Nenhuma delas apaga dados. A `03` é a única que muda o que a app antiga consegue fazer.

## Testes

Em `supabase/tests/` estão os testes que correram contra um Postgres normal (16.2) para
confirmar as regras do jogo: papéis sorteados, Mr. White nunca começa, empates, vitória dos
civis e dos infiltrados, palpite com acentos, e o fecho das tabelas. **Não corras estes
ficheiros no projeto de produção** — criam partidas de teste. Servem para uma base local.
