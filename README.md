# Passagem de Ano 26/27

App para a malta combinar a festa: quem traz o quê, fotos com moldura, timeline e jogos.

## Correr localmente

```
npm install
npm run dev
```

Sem Supabase, a lista fica só no browser (modo teste).

## Ligar ao Supabase

1. No Supabase, abre o SQL Editor e corre `supabase/schema.sql`.
2. Copia `.env.example` para `.env` e preenche com o URL e a anon key do projeto.
3. No Vercel, põe as mesmas duas variáveis em Settings → Environment Variables.

## Modo anfitrião

Editar a info da festa, apagar itens dos outros, forçar a fase dos prémios e mandar avisos
exige um código. Define `VITE_HOST_CODE` nas variáveis de ambiente do Vercel (e no `.env`
para testares em casa) e volta a publicar. Sem essa variável o modo fica fechado.

Entra-se com 10 toques no ecrã de entrada, ou com `?anfitriao` no link, e depois o código.
Para sair, toca na coroa ao lado do teu nome.

Nota: o código vai dentro do JavaScript publicado, por isso trava quem tente o link ou os
toques, não quem leia o ficheiro. Para isso era preciso login a sério.

## Base de dados

`supabase/schema.sql` cria tudo de zero (num projeto novo). Para uma base que já está a
andar, os ficheiros em `supabase/migrations/` são para correr por ordem — vê o README dessa
pasta, porque uma delas só deve ser corrida depois de publicares a app.
