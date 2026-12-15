// Manda um aviso (web push) a todos os telemóveis subscritos.
// Só a base de dados a chama (horário com pg_cron e quando o anfitrião muda os prémios).
// POST { titulo, texto, url, para? }  com o cabeçalho x-segredo (para = só para essa pessoa)
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('só POST', { status: 405 })
  const { data: cfg } = await sb.from('avisos_config').select('chave, valor')
  const c = Object.fromEntries((cfg ?? []).map((r) => [r.chave, r.valor]))
  if (!c.segredo || req.headers.get('x-segredo') !== c.segredo) return new Response('não', { status: 401 })

  const { titulo, texto, url, para } = await req.json()
  webpush.setVapidDetails('https://pda2627.vercel.app', c.vapid_publica, c.vapid_privada)
  const msg = JSON.stringify({ titulo, texto, url: url || '/' })

  let q = sb.from('push_subs').select('endpoint, sub')
  if (para) q = q.eq('name', para)
  const { data: subs } = await q
  let ok = 0
  const mortos: string[] = []
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification(s.sub, msg, { TTL: 1800, urgency: 'high' })
      ok++
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode
      if (st === 404 || st === 410) mortos.push(s.endpoint)
      else console.error('falhou', st, String(e).slice(0, 200))
    }
  }))
  if (mortos.length) await sb.from('push_subs').delete().in('endpoint', mortos)
  return Response.json({ enviados: ok, total: subs?.length ?? 0, removidos: mortos.length })
})
