import { APP, PLAYLIST } from './dados.js'

const AJUDA = `Olá! Sou o *PDAlfred* 🤵, o ajudante da PDA. Podes pedir-me:

🍕 */comida*: quem traz comida e doces
🍾 */bebida*: quem traz bebidas
🧊 */outros*: gelo e outras coisas
🎯 */falta*: o que ainda falta levar
🙋 */trago* e o que levas: ponho logo na lista (ex: /trago gin, tostas e gelo)
🕘 */horario*: a que horas é
📍 */morada*: onde é
🎶 */playlist*: o link para pores músicas

Tens outra dúvida ou uma ideia de jogo? Identifica-me na mensagem e eu respondo, com uma ajudinha da AI 💛

A app: ${APP}`

const EMOJI = { comida: '🍕', bebida: '🍾', doces: '🍰', gelo: '🧊' }

// A app junta 'gelo' e 'outros' numa só categoria. O bot grava 'gelo', que todas as versões da app mostram
export const eDe = (i, cat) => i.category === cat || (cat === 'gelo' && i.category === 'outros')

const limpo = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const palavras = (t) => limpo(t).split(/[^a-z0-9]+/).filter((w) => w.length >= 3)
const igual = (a, b) => a === b || a === `${b}s` || b === `${a}s`

// Uma falta só fica tratada se todas as palavras dela estiverem no que a pessoa escreveu
export const faltaPara = (item, faltas) =>
  faltas.find((n) => {
    const ps = palavras(n.item)
    return ps.length > 0 && ps.every((p) => palavras(item).some((w) => igual(w, p)))
  })

export const porLevar = (needs, items) => needs.filter((n) => !items.some((i) => i.need_id === n.id))

// O nome do WhatsApp passa a ser o da app quando só há uma pessoa que pode ser
export function nomeNaApp(nome, pessoas) {
  const n = limpo(nome).trim()
  const exato = pessoas.find((p) => limpo(p).trim() === n)
  if (exato) return exato
  const primeiro = pessoas.filter((p) => limpo(p).trim().split(/\s+/)[0] === n.split(/\s+/)[0])
  return primeiro.length === 1 ? primeiro[0] : nome.trim().slice(0, 40)
}

const linhas = (items, cat) => items.filter((i) => eDe(i, cat)).map((i) => `• ${i.item} (${i.name})`).join('\n')
const seccao = (titulo, items, cat) => `${titulo}\n${linhas(items, cat) || 'Ainda ninguém disse nada 🥺'}`

// Devolve a resposta, ou null se o texto não for um comando
export async function comando(texto, { nome, dados, separar }) {
  const m = texto.trim().match(/^\/\s?([\p{L}]+)(?:\s+([\s\S]+))?$/u)
  if (!m) return null
  const [, cmd, resto = ''] = m
  switch (limpo(cmd)) {
    case 'ajuda':
    case 'help':
      return AJUDA
    case 'comida': {
      const items = await dados.items()
      return `${seccao('🍕 *Comida*', items, 'comida')}\n\n${seccao('🍰 *Doces*', items, 'doces')}`
    }
    case 'bebida':
    case 'bebidas':
      return seccao('🍾 *Bebidas*', await dados.items(), 'bebida')
    case 'outros':
      return seccao('🧊 *Gelo e outros*', await dados.items(), 'gelo')
    case 'falta':
    case 'faltas': {
      const [needs, items] = await Promise.all([dados.needs(), dados.items()])
      const f = porLevar(needs, items)
      if (!f.length) return 'Não falta nada da lista, vocês são os maiores 💛'
      return `🎯 *Ainda falta:*\n${f.map((n) => `• ${n.item}`).join('\n')}\n\nLevas alguma? Escreve */trago* e o nome dela 🙏`
    }
    case 'trago': {
      const levo = resto.trim()
      if (!levo) return 'Diz-me o que levas, assim: */trago 2 sacos de gelo* 😊'
      if (levo.length > 300) return 'Ui, é muita coisa de uma vez 😅 Divide em duas mensagens, por favor.'
      const [needs, items, pessoas, coisas] = await Promise.all([dados.needs(), dados.items(), dados.pessoas(), separar(levo)])
      if (!coisas.length) return 'Não percebi o que levas 🙈 Escreve assim: */trago 2 sacos de gelo*'
      const name = nomeNaApp(nome, pessoas)
      const faltas = porLevar(needs, items)
      const tratadas = []
      const rows = coisas.map(({ item, category }) => {
        const falta = faltaPara(item, faltas.filter((n) => !tratadas.includes(n)))
        if (falta) tratadas.push(falta)
        return { name, item, category: falta?.category || category, need_id: falta?.id ?? null }
      })
      await dados.addItems(rows)
      const menos = tratadas.length ? `\n${tratadas.length === 1 ? 'Menos uma coisa' : `Menos ${tratadas.length} coisas`} a faltar: ${tratadas.map((n) => n.item).join(', ')} ✅` : ''
      if (rows.length === 1) return `Boa, ${name}! Já pus *${rows[0].item}* na lista 💛${menos}`
      const grupos = Object.entries(EMOJI).flatMap(([c, e]) => {
        const r = rows.filter((x) => eDe(x, c))
        return r.length ? [`${e} ${r.map((x) => x.item).join(', ')}`] : []
      })
      return `Boa, ${name}! Já pus na lista 💛\n${grupos.join('\n')}${menos}`
    }
    case 'horario':
    case 'horas': {
      const { hora } = await dados.info()
      return hora ? `🕘 Dia 31 de dezembro, ${hora}` : 'É dia 31 de dezembro! A hora certa ainda não está na app, digo-vos assim que souber 💛'
    }
    case 'morada': {
      const { morada } = await dados.info()
      return morada
        ? `📍 ${morada}\nhttps://www.google.com/maps/search/?api=1&query=${encodeURIComponent(morada)}`
        : 'A morada ainda não está na app, digo-vos assim que souber 💛'
    }
    case 'playlist':
      return `🎶 A playlist da festa:\n${PLAYLIST}\n\nPara pedires músicas, usa a app: ${APP}`
    default:
      return 'Esse não conheço 🙈 Escreve */ajuda* para veres os comandos.'
  }
}
