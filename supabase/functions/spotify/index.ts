// Ponte entre a app e o Spotify do anfitrião.
// GET  ?login=<chave>        -> manda o anfitrião para o login do Spotify
// GET  ?code=...&state=...    -> o Spotify volta aqui; guardamos os tokens
// POST { acao: 'estado' | 'pesquisar' | 'adicionar', ... }
import { createClient } from 'npm:@supabase/supabase-js@2'

const URL_SB = Deno.env.get('SUPABASE_URL')!
const sb = createClient(URL_SB, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const APP = 'https://pda2627.vercel.app'
const AQUI = `${URL_SB}/functions/v1/spotify`
const SCOPES = 'playlist-modify-public playlist-modify-private playlist-read-private user-modify-playback-state user-read-playback-state user-read-currently-playing'
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

async function conta() {
  const { data } = await sb.from('spotify_conta').select('*').eq('id', 1).single()
  return data
}

async function pedirToken(c: any, body: Record<string, string>) {
  const SEGREDO = Deno.env.get('SPOTIFY_CLIENT_SECRET') ?? ''
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${c.client_id}:${SEGREDO}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(body),
  })
  if (!r.ok) {
    console.error('token falhou', r.status, await r.text(), 'segredo definido:', SEGREDO.length > 0)
    throw new Error(`token ${r.status}`)
  }
  const t = await r.json()
  await sb.from('spotify_conta').update({
    access_token: t.access_token,
    expires_at: new Date(Date.now() + (t.expires_in - 60) * 1000).toISOString(),
    ...(t.refresh_token ? { refresh_token: t.refresh_token } : {}),
  }).eq('id', 1)
  return t.access_token as string
}

async function token() {
  const c = await conta()
  if (!c?.refresh_token) return null
  if (c.access_token && new Date(c.expires_at) > new Date()) return c.access_token as string
  return pedirToken(c, { grant_type: 'refresh_token', refresh_token: c.refresh_token })
}

async function api(path: string, init: RequestInit = {}) {
  const t = await token()
  if (!t) throw new Error('desligado')
  return fetch(`https://api.spotify.com/v1${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  })
}

const faixa = (t: any) => ({
  uri: t.uri,
  titulo: t.name,
  artista: (t.artists ?? []).map((a: any) => a.name).join(', '),
  imagem: t.album?.images?.at(-1)?.url ?? t.album?.images?.[0]?.url ?? null,
})

// idade = há quantos ms a resposta foi guardada (para acertar o progresso da música)
let cache: { t: number; body: unknown } = { t: 0, body: null }
let cacheLista: { t: number; faixas: unknown[] } = { t: 0, faixas: [] }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const u = new URL(req.url)

  try {
    // 1) Login do anfitrião
    if (req.method === 'GET' && u.searchParams.has('login')) {
      const c = await conta()
      if (!c || u.searchParams.get('login') !== c.chave) return new Response('Link inválido', { status: 403 })
      const q = new URLSearchParams({
        client_id: c.client_id, response_type: 'code', redirect_uri: AQUI, scope: SCOPES, state: c.chave,
      })
      return Response.redirect(`https://accounts.spotify.com/authorize?${q}`, 302)
    }

    // 2) O Spotify volta aqui depois do login
    if (req.method === 'GET' && u.searchParams.has('code')) {
      const c = await conta()
      if (!c || u.searchParams.get('state') !== c.chave) return new Response('Pedido inválido', { status: 403 })
      await pedirToken(c, { grant_type: 'authorization_code', code: u.searchParams.get('code')!, redirect_uri: AQUI })
      return Response.redirect(`${APP}/?spotify=ok`, 302)
    }

    if (req.method !== 'POST') return json({ erro: 'metodo' }, 405)
    const b = await req.json()

    if (b.acao === 'estado') {
      // Muitos telemóveis perguntam isto ao mesmo tempo: guarda a resposta uns segundos
      if (Date.now() - cache.t < 8000) return json({ ...(cache.body as object), idade: Date.now() - cache.t })
      const c = await conta()
      if (!c?.refresh_token || !c.playlist_id) return json({ ligado: false })
      const [p, a] = await Promise.all([
        api(`/playlists/${c.playlist_id}?fields=name,external_urls,images`),
        api('/me/player/currently-playing'),
      ])
      const pl = p.ok ? await p.json() : null
      const agora = a.status === 200 ? await a.json() : null
      const body = {
        ligado: true,
        playlist: pl && { nome: pl.name, url: pl.external_urls?.spotify, imagem: pl.images?.[0]?.url ?? null },
        aTocar: agora?.is_playing && agora.item
          ? { ...faixa(agora.item), capa: agora.item.album?.images?.[0]?.url ?? null, progresso: agora.progress_ms, duracao: agora.item.duration_ms }
          : null,
      }
      cache = { t: Date.now(), body }
      return json({ ...body, idade: 0 })
    }

    if (b.acao === 'playlist') {
      if (Date.now() - cacheLista.t < 20000) return json({ faixas: cacheLista.faixas })
      const c = await conta()
      const faixas: unknown[] = []
      let path: string | null = `/playlists/${c.playlist_id}/items?limit=50`
      for (let i = 0; path && i < 20; i++) {
        const r = await api(path)
        if (!r.ok) return json({ erro: 'playlist' }, 502)
        const d = await r.json()
        for (const e of d.items ?? []) {
          const t = e.item ?? e.track
          if (t?.uri?.startsWith('spotify:track:')) faixas.push(faixa(t))
        }
        path = d.next ? d.next.replace('https://api.spotify.com/v1', '') : null
      }
      cacheLista = { t: Date.now(), faixas }
      return json({ faixas })
    }

    if (b.acao === 'pesquisar') {
      const q = String(b.q ?? '').slice(0, 100).trim()
      if (!q) return json({ faixas: [] })
      const r = await api(`/search?type=track&limit=10&q=${encodeURIComponent(q)}`)
      if (!r.ok) return json({ erro: 'pesquisa' }, 502)
      const d = await r.json()
      return json({ faixas: (d.tracks?.items ?? []).map(faixa) })
    }

    if (b.acao === 'adicionar') {
      const uri = String(b.uri ?? '')
      const nome = String(b.nome ?? '').trim().slice(0, 40)
      const destino = b.destino === 'fila' ? 'fila' : 'playlist'
      if (!/^spotify:track:[A-Za-z0-9]{22}$/.test(uri) || !nome) return json({ erro: 'dados' }, 400)

      // Só para mostrar na lista da app; limita tamanhos e só aceita capas do Spotify
      const img = String(b.imagem ?? '')
      const f = {
        uri,
        titulo: String(b.titulo ?? '?').slice(0, 120),
        artista: String(b.artista ?? '?').slice(0, 120),
        imagem: img.startsWith('https://i.scdn.co/') ? img : null,
      }

      const c = await conta()
      const r = destino === 'fila'
        ? await api(`/me/player/queue?uri=${encodeURIComponent(uri)}`, { method: 'POST' })
        : await api(`/playlists/${c.playlist_id}/items`, { method: 'POST', body: JSON.stringify({ uris: [uri] }) })
      if (!r.ok) return json({ erro: r.status === 404 ? 'sem-aparelho' : 'spotify' }, 409)

      if (destino === 'playlist') cacheLista.t = 0
      await sb.from('musicas').insert({ name: nome, ...f, destino })
      return json({ ok: true })
    }

    return json({ erro: 'acao' }, 400)
  } catch (e) {
    console.error(e)
    return json({ erro: e instanceof Error && e.message === 'desligado' ? 'desligado' : 'servidor' }, 500)
  }
})
