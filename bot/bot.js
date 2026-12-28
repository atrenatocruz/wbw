import './ficheiros.js'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import makeWASocket, { DisconnectReason, useMultiFileAuthState } from 'baileys'
import pino from 'pino'
import qrcode from 'qrcode-terminal'
import { criarDados } from './dados.js'
import { comando } from './comandos.js'
import { criarIA } from './ia.js'
import { paraEnviar } from './diaria.js'
import { lerMensagem } from './mensagem.js'

const aqui = (f) => fileURLToPath(new URL(f, import.meta.url))
const { DONO, GRUPO, ANTHROPIC_API_KEY } = process.env
if (!ANTHROPIC_API_KEY || !DONO) {
  console.error('Falta preencher ANTHROPIC_API_KEY ou DONO em bot/.env')
  process.exit(1)
}

// Último dia enviado e sugestões, para não se perderem se o bot reiniciar
const FICHEIRO = aqui('./estado.json')
const estado = existsSync(FICHEIRO) ? JSON.parse(readFileSync(FICHEIRO, 'utf8')) : { ultimoDia: '', sugestoes: [] }
estado.pesquisas ??= {} // quantas perguntas com pesquisa já fez cada pessoa
const gravar = () => writeFileSync(FICHEIRO, JSON.stringify(estado, null, 2))

// Criar este ficheiro faz o bot mandar já a mensagem do dia (uma vez)
const ENVIAR_JA = aqui('./enviar-ja')

const MAX_PESQUISAS = 5 // por pessoa, no total até à festa

const dados = criarDados()
const ia = criarIA(dados)
const { state, saveCreds } = await useMultiFileAuthState(aqui('./auth'))
const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), autoConnect: false, syncFullHistory: false, markOnlineOnConnect: false })

let grupo = null
async function procurarGrupo() {
  const todos = Object.values(await sock.groupFetchAllParticipating())
  const certos = GRUPO ? todos.filter((g) => g.subject.trim() === GRUPO.trim()) : todos
  const novo = certos.length === 1 ? certos[0].id : null
  if (novo && novo !== grupo) console.log(`✅ A responder no grupo "${certos[0].subject}"`)
  if (!novo) console.log(todos.length ? `⚠️ Escreve GRUPO="nome do grupo" em bot/.env. Estou em: ${todos.map((g) => g.subject).join(' | ')}` : '⏳ Ainda não estou em nenhum grupo. Junta o meu número ao grupo.')
  grupo = novo
  estado.grupo = novo ? certos[0].subject : null
  gravar()
}

sock.ev.on('creds.update', () => saveCreds().catch((e) => console.error('Guardar sessão:', e.message)))
sock.ev.on('connection.update', ({ connection, qr, lastDisconnect }) => {
  if (qr) {
    console.log('\nNo telemóvel do bot: WhatsApp > Dispositivos associados > Associar dispositivo\n')
    qrcode.generate(qr, { small: true })
  }
  if (connection === 'open') {
    console.log('✅ Ligado ao WhatsApp')
    procurarGrupo().catch((e) => console.error('Grupo:', e.message))
  }
  if (connection === 'close') {
    const codigo = lastDisconnect?.error?.output?.statusCode
    console.log(`Ligação fechada (${codigo ?? '?'})`)
    if (codigo === DisconnectReason.loggedOut) console.log('O WhatsApp desligou este dispositivo. Apaga a pasta bot/auth, arranca outra vez e lê o QR code.')
  }
})
sock.ev.on('groups.upsert', () => procurarGrupo().catch((e) => console.error('Grupo:', e.message)))

async function tratar(msg) {
  if (msg.key.fromMe || !grupo || msg.key.remoteJid !== grupo) return
  if (Date.now() / 1000 - Number(msg.messageTimestamp) > 600) return // mensagens antigas, de quando o PC esteve desligado
  const { texto, paraMim, citada, nome } = lerMensagem(msg, sock.user)
  const eComando = /^\/\s?\p{L}/u.test(texto)
  if (!eComando && !paraMim) return
  const responder = (text) => sock.sendMessage(grupo, { text }, { quoted: msg })
  try {
    await sock.sendPresenceUpdate('composing', grupo)
    const r = eComando ? await comando(texto, { nome, dados, separar: ia.separar }) : null
    if (r) return await responder(r)
    if (!texto) return await responder('Diz, diz! 😊 Se quiseres ver os comandos, escreve */ajuda*')
    const pessoa = msg.key.participant
    const feitas = estado.pesquisas[pessoa] || 0
    const { resposta, sugestao, pesquisou } = await ia.responder({ nome, texto, citada, pesquisar: feitas < MAX_PESQUISAS })
    if (pesquisou) {
      estado.pesquisas[pessoa] = (estado.pesquisas[pessoa] || 0) + 1
      gravar()
    }
    if (sugestao) {
      estado.sugestoes.push({ nome, sugestao, quando: new Date().toISOString(), enviada: false })
      gravar()
    }
    await responder(resposta)
    await mandarSugestoes()
  } catch (e) {
    console.error('Erro a responder:', e.message)
    await responder('Ai, baralhei-me todo 🙈 Tenta outra vez daqui a pouco, ou usa */ajuda*').catch(() => {})
  }
}
sock.ev.on('messages.upsert', ({ messages, type }) => {
  if (type === 'notify') for (const m of messages) tratar(m).catch((e) => console.error('Mensagem:', e.message))
})

let aMandar = false
async function mandarSugestoes() {
  if (aMandar) return
  aMandar = true
  try {
    for (const s of estado.sugestoes.filter((x) => !x.enviada)) {
      await sock.sendMessage(`${DONO}@s.whatsapp.net`, { text: `💡 Sugestão de *${s.nome}*:\n${s.sugestao}` })
      s.enviada = true
      gravar()
    }
  } finally {
    aMandar = false
  }
}

let aVerificar = false
setInterval(async () => {
  if (aVerificar || !grupo || sock.status !== 'open') return
  aVerificar = true
  try {
    const ja = existsSync(ENVIAR_JA)
    if (ja) unlinkSync(ENVIAR_JA) // antes de enviar, para nunca sair duas vezes
    const m = paraEnviar(new Date(), estado.ultimoDia, ja)
    if (m) {
      await sock.sendMessage(grupo, { text: m.texto })
      estado.ultimoDia = m.dia
      estado.ultimoEnvio = { grupo: estado.grupo, quando: new Date().toISOString() }
      gravar()
      console.log(`Mensagem de ${m.dia} enviada`)
    }
    await mandarSugestoes()
  } catch (e) {
    console.error('Envio automático:', e.message)
  } finally {
    aVerificar = false
  }
}, 30_000)

// Só falha de vez se ninguém ler o QR code ou se o WhatsApp recusar; o resto ele volta a ligar sozinho
await sock.connect().catch((e) => {
  console.error('Não deu para ligar:', e.message)
  process.exit(1)
})
