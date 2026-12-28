// Mensagem das 10h, uma por dia até à festa, cada uma com um lembrete diferente
const FIM = '*/ajuda* mostra os comandos e */falta* o que ainda falta levar. Se tiverem dúvidas, identifiquem-me e eu tento responder 💛'

export const MENSAGENS = {
  '2026-12-28': `Bom dia, malta! 🥰 Sou o *PDAlfred* 🤵, o vosso ajudante da PDA, e faltam só 3 dias!\n\nSe tiverem ideias de jogos para fazermos, digam-me, que eu guardo todas 🎲\n\n${FIM}`,
  '2026-12-29': `Bom dia, malta! ☀️ Fala o PDAlfred 🤵 Já só faltam 2 dias para a PDA!\n\nNão se esqueçam de adicionar músicas à playlist, senão depois não vale reclamar do som 🎶 O link está em */playlist*\n\n${FIM}`,
  '2026-12-30': `Bom dia, gente linda! 🥰 O PDAlfred 🤵 veio avisar: a PDA é já AMANHÃ!\n\nQuem ainda não disse o que leva, ainda vai a tempo: escrevam */trago* e o que é, que eu ponho na lista 🛒\n\n${FIM}`,
  '2026-12-31': `BOM DIA, MALTA! 🎉 É HOJE!! O PDAlfred 🤵 quase nem dormiu 🥹\n\nAntes de saírem de casa, vejam se não se esquecem de nada: o que ficaram de levar, um casaco e o telemóvel carregado para as fotos 📸\n\n${FIM}\n\nAté logo!`,
}

const partes = (d) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]))
  return { dia: `${p.year}-${p.month}-${p.day}`, hora: Number(p.hour) }
}

// Se o PC estava desligado às 10h, ainda manda até às 13h.
// Com "ja" manda a do dia a qualquer hora, mesmo que já tenha saído
export function paraEnviar(agora, ultimoDia, ja = false) {
  const { dia, hora } = partes(agora)
  if (!MENSAGENS[dia] || (!ja && (hora < 10 || hora >= 13 || dia === ultimoDia))) return null
  return { dia, texto: MENSAGENS[dia] }
}
