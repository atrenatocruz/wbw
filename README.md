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
