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
    .channel(table)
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

export async function addPhoto(blob, name, takenAt, desafio = null) {
  const path = `${crypto.randomUUID()}.jpg`
  const up = await sb.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg' })
  if (up.error) throw up.error
  const { error } = await sb.from('photos').insert({ name, path, taken_at: takenAt.toISOString(), desafio })
  if (error) throw error
}

export async function removePhoto(row) {
  await sb.storage.from('fotos').remove([row.path])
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
  const [a, b] = await Promise.all([sb.from('items').select('name'), sb.from('photos').select('name')])
  return [...(a.data || []), ...(b.data || [])].map((r) => r.name)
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
