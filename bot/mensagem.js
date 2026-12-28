import { areJidsSameUser, normalizeMessageContent } from 'baileys'

// Tira de uma mensagem do WhatsApp o que o bot precisa
export function lerMensagem(msg, eu) {
  const c = normalizeMessageContent(msg.message) || {}
  const texto = c.conversation || c.extendedTextMessage?.text || c.imageMessage?.caption || c.videoMessage?.caption || ''
  const ctx = c.extendedTextMessage?.contextInfo || c.imageMessage?.contextInfo || c.videoMessage?.contextInfo
  const souEu = (jid) => Boolean(jid) && [eu.id, eu.lid].some((x) => x && areJidsSameUser(jid, x))
  const mencao = (ctx?.mentionedJid || []).some(souEu)
  const aMim = Boolean(ctx?.quotedMessage) && souEu(ctx.participant)
  const q = aMim ? normalizeMessageContent(ctx.quotedMessage) : null
  let limpo = texto
  for (const jid of [eu.id, eu.lid]) if (jid) limpo = limpo.replaceAll(`@${jid.split(/[:@]/)[0]}`, '')
  return {
    texto: limpo.trim(),
    paraMim: mencao || aMim,
    citada: q?.conversation || q?.extendedTextMessage?.text || '',
    nome: msg.pushName?.trim() || 'Alguém',
  }
}
