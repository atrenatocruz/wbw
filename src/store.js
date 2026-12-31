import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const online = Boolean(url && key)
const sb = online ? createClient(url, key) : null

// Sem chaves do Supabase, guarda só neste telemóvel (para testar)
const LS = 'wbw-items'
const readLocal = () => JSON.parse(localStorage.getItem(LS) || '[]')
const writeLocal = (rows) => localStorage.setItem(LS, JSON.stringify(rows))

export async function listItems() {
  if (!sb) return readLocal()
  const { data, error } = await sb.from('items').select('*').order('created_at')
  if (error) throw error
  return data
}

export async function addItem(row) {
  if (!sb) {
    writeLocal([...readLocal(), { ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() }])
    return
  }
  const { error } = await sb.from('items').insert(row)
  if (error) throw error
}

export async function updateItem(id, patch) {
  if (!sb) return writeLocal(readLocal().map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const { error } = await sb.from('items').update(patch).eq('id', id)
  if (error) throw error
}

// Coisas que faltam (só com Supabase)
export async function listNeeds() {
  if (!sb) return []
  const { data, error } = await sb.from('needs').select('*').order('created_at')
  if (error) throw error
  return data
}

export async function addNeed(row) {
  const { error } = await sb.from('needs').insert(row)
  if (error) throw error
}

export async function removeNeed(id) {
  const { error } = await sb.from('needs').delete().eq('id', id)
  if (error) throw error
}

export async function removeItem(id) {
  if (!sb) return writeLocal(readLocal().filter((r) => r.id !== id))
  const { error } = await sb.from('items').delete().eq('id', id)
  if (error) throw error
}

export function subscribe(onChange, table = 'items') {
  if (!sb) return () => {}
  const ch = sb
    .channel(`${table}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table }, onChange)
    .subscribe()
  return () => sb.removeChannel(ch)
}

// Fotos da timeline (só funciona com Supabase)
export async function listPhotos() {
  const { data, error } = await sb.from('photos').select('*').order('taken_at')
  if (error) throw error
  return data
}

export function photoUrl(path) {
  return sb.storage.from('fotos').getPublicUrl(path).data.publicUrl
}

// Miniatura pequena para a grelha da timeline
async function miniatura(blob) {
  const img = await createImageBitmap(blob)
  const s = Math.min(1, 400 / img.width)
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s)
  c.height = Math.round(img.height * s)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.7))
}

// Erro que não vale a pena repetir: o ficheiro é grande de mais, a base recusou, etc.
// Sem isto, uma foto que falha sempre ficava à frente da fila para sempre.
// O armazenamento manda o estado em texto ('413'); a tabela só manda o código do
// Postgres (22 e 23: dados recusados, 42: sem permissão).
const permanente = (e) => {
  const st = Number(e?.statusCode) || e?.status
  return (st >= 400 && st < 500 && st !== 408 && st !== 429) || /^(22|23|42)...$/.test(e?.code || '')
}
const MAX_TENTATIVAS = 6

// Envia uma foto. O id torna o envio repetível sem duplicar (útil para a fila)
async function subirFoto({ id, blob, name, takenAt, desafio }) {
  const path = `${id}.jpg`
  const thumb = `${id}_t.jpg`
  const opts = { contentType: 'image/jpeg', upsert: true }
  const [a, b] = await Promise.all([
    sb.storage.from('fotos').upload(path, blob, opts),
    // A miniatura é um extra: se falhar, a foto sobe na mesma
    miniatura(blob).then((t) => sb.storage.from('fotos').upload(thumb, t, opts)).catch(() => ({ error: true })),
  ])
  if (a.error) throw a.error
  const { error } = await sb.from('photos').upsert(
    { id, name, path, thumb: b.error ? null : thumb, taken_at: new Date(takenAt).toISOString(), desafio },
    { onConflict: 'id', ignoreDuplicates: true },
  )
  if (error) throw error
}

// Fila de fotos por enviar, guardada no telemóvel (IndexedDB) para não se perderem sem rede
const db = () => new Promise((res, rej) => {
  const r = indexedDB.open('wbw-fila', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' })
  r.onsuccess = () => res(r.result)
  r.onerror = () => rej(r.error)
})
async function fila(modo, fn) {
  const d = await db()
  return new Promise((res, rej) => {
    const t = d.transaction('fotos', modo)
    const q = fn(t.objectStore('fotos'))
    t.oncomplete = () => res(q?.result)
    t.onerror = () => rej(t.error)
  })
}
const avisarFila = async () => {
  const n = await fila('readonly', (s) => s.count()).catch(() => 0)
  window.dispatchEvent(new CustomEvent('wbw-fila', { detail: n }))
  return n
}
const avisarFalhadas = (n) => window.dispatchEvent(new CustomEvent('wbw-fila-falhou', { detail: n }))
export const contarFila = avisarFila

// Devolve 'enviada', 'na-fila' ou 'falhou' (esta não vale a pena repetir)
export async function addPhoto(blob, name, takenAt, desafio = null) {
  const item = { id: crypto.randomUUID(), blob, name, takenAt: takenAt.toISOString(), desafio, tentativas: 0 }
  try {
    await subirFoto(item)
    return 'enviada'
  } catch (e) {
    if (permanente(e)) return 'falhou'
    await fila('readwrite', (s) => s.put(item))
    avisarFila()
    return 'na-fila'
  }
}

let aProcessar = false
export async function processarFila() {
  if (!sb || aProcessar || !navigator.onLine) return
  aProcessar = true
  try {
    const itens = await fila('readonly', (s) => s.getAll())
    let desistiram = 0
    for (const item of itens || []) {
      try {
        await subirFoto(item)
        await fila('readwrite', (s) => s.delete(item.id))
      } catch (e) {
        // Problema do próprio ficheiro: conta a tentativa e segue para a próxima,
        // em vez de deixar a fila parada nesta foto para sempre.
        if (!permanente(e)) break // rede ou servidor em baixo: tenta mais tarde
        const tentativas = (item.tentativas || 0) + 1
        if (tentativas >= MAX_TENTATIVAS) {
          await fila('readwrite', (s) => s.delete(item.id))
          desistiram++
        } else {
          await fila('readwrite', (s) => s.put({ ...item, tentativas }))
        }
      }
    }
    if (desistiram) avisarFalhadas(desistiram)
  } finally {
    aProcessar = false
    avisarFila()
  }
}

export async function removePhoto(row) {
  await sb.storage.from('fotos').remove([row.path, row.thumb].filter(Boolean))
  const { error } = await sb.from('photos').delete().eq('id', row.id)
  if (error) throw error
}

// Reações às fotos
export const EMOJIS = ['🔥', '😂', '❤️', '🥳']

export async function listReactions() {
  const { data, error } = await sb.from('reactions').select('photo_id, name, emoji')
  if (error) throw error
  return data
}

export async function toggleReaction(photoId, name, emoji, on) {
  const q = on
    ? sb.from('reactions').insert({ photo_id: photoId, name, emoji })
    : sb.from('reactions').delete().match({ photo_id: photoId, name, emoji })
  const { error } = await q
  if (error) throw error
}

// Nomes de quem já usou a app (lista e fotos), para a roleta
export async function listNames() {
  if (!sb) return []
  const r = await Promise.all(['pessoas', 'items', 'photos'].map((t) => sb.from(t).select('name')))
  return r.flatMap((x) => x.data || []).map((x) => x.name).filter((n) => n !== ADMIN)
}

// Spotify do anfitrião (via função no servidor)
export async function spotify(body) {
  const r = await fetch(`${url}/functions/v1/spotify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key },
    body: JSON.stringify(body),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.erro || 'erro')
  return d
}

export async function listMusicas() {
  const { data, error } = await sb.from('musicas').select('*').order('created_at', { ascending: false }).limit(30)
  if (error) throw error
  return data
}

// Votação ao vivo: a ronda mais recente é a atual
export async function votacaoAtual() {
  const { data } = await sb.from('votacoes').select('*').order('created_at', { ascending: false }).limit(1)
  const v = data?.[0]
  if (!v) return null
  const { data: votos } = await sb.from('votos').select('eleitor, alvo').eq('votacao_id', v.id)
  return { ...v, votos: votos || [] }
}
export async function novaVotacao(pergunta) {
  const { error } = await sb.from('votacoes').insert({ pergunta })
  if (error) throw error
}
export async function votar(votacao_id, eleitor, alvo) {
  const { error } = await sb.from('votos').upsert({ votacao_id, eleitor, alvo })
  if (error) throw error
}

// Prémios da noite
export async function premios() {
  // A coluna revelados pode ainda não existir (migração por correr): nesse caso
  // a app continua a funcionar, só que cada telemóvel revela por si.
  const [f, v] = await Promise.all([
    sb.from('premios_fase').select('fase, revelados').eq('id', 1).single(),
    sb.from('premios_votos').select('categoria, eleitor, alvo'),
  ])
  let fase = f.data
  if (f.error) {
    const so = await sb.from('premios_fase').select('fase').eq('id', 1).single()
    fase = so.data
  }
  return { votos: v.data || [], fase: fase?.fase || 'auto', revelados: fase?.revelados || 0 }
}
export async function votarPremio(categoria, eleitor, alvo) {
  const { error } = await sb.from('premios_votos').upsert({ categoria, eleitor, alvo })
  if (error) throw error
}
// Só a fase, para o cartão dos Jogos não ir buscar os votos todos
export async function fasePremiosAtual() {
  const { data } = await sb.from('premios_fase').select('fase').eq('id', 1).single()
  return data?.fase || 'auto'
}
// Revela o prémio seguinte para todos os telemóveis
export async function revelarPremio() {
  const { data, error } = await sb.rpc('revelar_premio')
  if (error) throw error
  return typeof data === 'number' ? data : 0
}
export async function mudarFasePremios(fase) {
  // Ao sair da fase revelada, a contagem volta a zero
  const patch = fase === 'revelada' ? { fase } : { fase, revelados: 0 }
  const { error } = await sb.from('premios_fase').update(patch).eq('id', 1)
  if (!error) return
  if (!patch.revelados) throw error
  const r = await sb.from('premios_fase').update({ fase }).eq('id', 1)
  if (r.error) throw r.error
}

// Super admin escondido: não entra em listas nem aparece a ninguém
export const ADMIN = 'admin·pda'
const semAdmin = (n) => n !== ADMIN

// Quem já entrou na app (para o "chegou à festa" e o recap)
export async function entrar(name) {
  if (!sb || name === ADMIN) return
  await sb.from('pessoas').upsert({ name }, { onConflict: 'name', ignoreDuplicates: true })
}
export async function listPessoas() {
  const { data, error } = await sb.from('pessoas').select('name, criado').order('criado')
  if (error) throw error
  return data.filter((p) => semAdmin(p.name))
}
// Avisos no telemóvel (web push)
export const VAPID = 'BOvj-By1DLQ6HzRmT6qT9CzilOeX78rVfi8vlcj5xwN9S52zKkCNUnOy9DQGQ1WTIKuuKuCKWdcIwf_AJqR_J0U'
export async function guardarSub(sub, name) {
  const { error } = await sb.rpc('guardar_sub', { p_endpoint: sub.endpoint, p_name: name, p_sub: sub })
  if (error) throw error
}

// Photo Roulette: fotos da galeria de cada um, todos adivinham de quem é
export async function prPartida() {
  const { data } = await sb.from('pr_partidas').select('*').order('created_at', { ascending: false }).limit(1)
  const p = data?.[0]
  if (!p) return null
  const [f, g] = await Promise.all([
    sb.from('pr_fotos').select('id, name, path').eq('partida_id', p.id),
    sb.from('pr_palpites').select('foto_id, name, palpite, pontos').eq('partida_id', p.id),
  ])
  return { ...p, lista: f.data || [], palpites: g.data || [] }
}
// Nova partida: apaga a anterior (e as fotos dela) para as fotos não ficarem guardadas
export async function prNova(antiga) {
  if (antiga) {
    const paths = antiga.lista.map((f) => f.path)
    if (paths.length) await sb.storage.from('fotos').remove(paths)
    await sb.from('pr_partidas').delete().eq('id', antiga.id)
  }
  const { error } = await sb.from('pr_partidas').insert({})
  if (error) throw error
}
async function reduzir(file) {
  const img = await createImageBitmap(file)
  const s = Math.min(1, 1280 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s)
  c.height = Math.round(img.height * s)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8))
}
export async function prEnviar(partida_id, name, file) {
  const path = `roleta/${partida_id}/${crypto.randomUUID()}.jpg`
  const { error: e1 } = await sb.storage.from('fotos').upload(path, await reduzir(file), { contentType: 'image/jpeg' })
  if (e1) throw e1
  const { error } = await sb.from('pr_fotos').insert({ partida_id, name, path })
  if (error) throw error
}
export async function prTirar(foto) {
  await sb.storage.from('fotos').remove([foto.path])
  await sb.from('pr_fotos').delete().eq('id', foto.id)
}
export async function prComecar(id, fotos) {
  const { error } = await sb.from('pr_partidas').update({ estado: 'jogo', fotos, ronda: 0 }).eq('id', id).eq('estado', 'lobby')
  if (error) throw error
}
// Só avança se ainda estiver nesta ronda (todos os telemóveis chamam, só o primeiro conta)
export async function prAvancar(p) {
  const fim = p.ronda + 1 >= p.fotos.length
  await sb.from('pr_partidas').update(fim ? { estado: 'fim' } : { ronda: p.ronda + 1 })
    .eq('id', p.id).eq('ronda', p.ronda).eq('estado', 'jogo')
}
export async function prPalpite(row) {
  const { error } = await sb.from('pr_palpites').insert(row)
  if (error && error.code !== '23505') throw error
}

// ===== Infiltrado =====
// As palavras, os papéis e os votos deixaram de ir para o telemóvel de todos:
// o estado vem de uma função (supabase/migrations/20261228_02_infiltrado_rpc.sql)
// que devolve só o que é de quem pergunta. Sem essa migração o jogo não abre -
// e diz porquê, em vez de ficar a fingir que é falta de rede.
const semMigracao = (e) => {
  const falta = e?.code === 'PGRST202' || /could not find the function/i.test(e?.message || '')
  return falta ? new Error('sem-migracao') : e
}

export async function infPartida(name) {
  const { data, error } = await sb.rpc('inf_estado', { p_name: name })
  if (error) throw semMigracao(error)
  return data || null
}
// Cria uma sala nova (apaga a anterior, se houver) e, se quiseres, leva os jogadores.
// Quem a cria fica dono: só ele começa e abre as votações
export async function infNova(antiga, dono, manter = []) {
  const { data, error } = await sb.rpc('inf_nova', { p_antiga: antiga?.id || null, p_manter: manter, p_dono: dono })
  if (error) throw semMigracao(error)
  return data
}
export async function infEntrar(p, name) {
  const { error } = await sb.rpc('inf_entrar', { p_partida: p.id, p_name: name })
  if (error) throw semMigracao(error)
}
export async function infSair(p, name) {
  const { error } = await sb.rpc('inf_sair', { p_partida: p.id, p_name: name })
  if (error) throw semMigracao(error)
}
// Sorteia papéis, par de palavras e ordem das pistas (tudo no servidor)
export async function infComecar(p, name) {
  const { error } = await sb.rpc('inf_comecar', { p_partida: p.id, p_name: name })
  if (error) throw semMigracao(error)
}
export async function infAbrirVoto(p, name) {
  const { error } = await sb.rpc('inf_abrir_voto', { p_partida: p.id, p_name: name })
  if (error) throw semMigracao(error)
}
// Vota; o servidor conta os votos e decide quem sai (o último voto fecha a ronda)
export async function infVotar(p, eleitor, alvo) {
  const { error } = await sb.rpc('inf_votar', { p_partida: p.id, p_eleitor: eleitor, p_alvo: alvo })
  if (error) throw semMigracao(error)
}
// Mr. White expulso tenta adivinhar a palavra dos civis
export async function infAdivinhar(p, name, palpite) {
  const { error } = await sb.rpc('inf_adivinhar', { p_partida: p.id, p_name: name, p_palpite: palpite })
  if (error) throw semMigracao(error)
}

// Info da festa (uma linha)
export async function infoFesta() {
  const { data, error } = await sb.from('info_festa').select('*').eq('id', 1).single()
  if (error) throw error
  return data
}
export async function gravarInfo({ morada, hora, wifi, wifi_pass, contactos, notas }) {
  const { error } = await sb.from('info_festa').update({ morada, hora, wifi, wifi_pass, contactos, notas }).eq('id', 1)
  if (error) throw error
}

// Aviso a quem ainda não disse o que traz: { enviados } ou { espera: true }
export async function lembrarFaltas() {
  const { data, error } = await sb.rpc('lembrar_faltas')
  if (error) throw error
  return data
}

// Bingo da festa
export async function listBingo() {
  const { data, error } = await sb.from('bingo').select('*')
  if (error) throw error
  return data.filter((b) => semAdmin(b.name))
}
export async function gravarBingo(row) {
  const { error } = await sb.from('bingo').upsert(row, { onConflict: 'name' })
  if (error) throw error
}
