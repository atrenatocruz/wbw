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
  const s = 400 / img.width
  const c = document.createElement('canvas')
  c.width = 400
  c.height = Math.round(img.height * s)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.7))
}

// Envia uma foto. O id torna o envio repetível sem duplicar (útil para a fila)
async function subirFoto({ id, blob, name, takenAt, desafio }) {
  const path = `${id}.jpg`
  const thumb = `${id}_t.jpg`
  const opts = { contentType: 'image/jpeg', upsert: true }
  const [a, b] = await Promise.all([
    sb.storage.from('fotos').upload(path, blob, opts),
    miniatura(blob).then((t) => sb.storage.from('fotos').upload(thumb, t, opts)),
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
export const contarFila = avisarFila

// Devolve 'enviada' ou 'na-fila'
export async function addPhoto(blob, name, takenAt, desafio = null) {
  const item = { id: crypto.randomUUID(), blob, name, takenAt: takenAt.toISOString(), desafio }
  try {
    await subirFoto(item)
    return 'enviada'
  } catch {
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
    for (const item of itens || []) {
      try {
        await subirFoto(item)
        await fila('readwrite', (s) => s.delete(item.id))
      } catch { break } // sem rede: tenta mais tarde
    }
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
  const [v, f] = await Promise.all([
    sb.from('premios_votos').select('categoria, eleitor, alvo'),
    sb.from('premios_fase').select('fase').eq('id', 1).single(),
  ])
  return { votos: v.data || [], fase: f.data?.fase || 'auto' }
}
export async function votarPremio(categoria, eleitor, alvo) {
  const { error } = await sb.from('premios_votos').upsert({ categoria, eleitor, alvo })
  if (error) throw error
}
export async function mudarFasePremios(fase) {
  const { error } = await sb.from('premios_fase').update({ fase }).eq('id', 1)
  if (error) throw error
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
