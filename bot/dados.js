// Dados da app: a mesma base de dados e a mesma chave pública do site
import { createClient } from '@supabase/supabase-js'

export const APP = 'https://pda2627.vercel.app'
export const PLAYLIST = 'https://open.spotify.com/playlist/5g9s7n9piRDjwffGCeYUYF'

export function criarDados() {
  const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY)
  const ver = async (q) => {
    const { data, error } = await q
    if (error) throw error
    return data
  }
  return {
    items: () => ver(sb.from('items').select('name,item,category,need_id').order('created_at')),
    needs: () => ver(sb.from('needs').select('id,item,category').order('created_at')),
    // Sem Wi-Fi nem contactos: esses só se veem na app
    info: async () => (await ver(sb.from('info_festa').select('morada,hora,notas').eq('id', 1)))[0] || {},
    pessoas: async () => (await ver(sb.from('pessoas').select('name'))).map((p) => p.name),
    addItems: (rows) => ver(sb.from('items').insert(rows)),
  }
}
