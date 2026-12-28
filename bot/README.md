# Bot de WhatsApp da PDA

1. `npm install --ignore-scripts` aqui e na pasta de cima.
2. Criar `bot/.env` com `ANTHROPIC_API_KEY`, `DONO` (indicativo + número) e, se o bot estiver em mais de um grupo, `GRUPO="nome do grupo"`.
3. `npm start` e ler o QR code com o telemóvel do bot.

`npm test` corre os testes sem WhatsApp. `auth/` é a sessão do WhatsApp: não partilhar.
Textos: comandos em `comandos.js`, mensagem das 10h em `diaria.js`, tom da AI em `ia.js`.
