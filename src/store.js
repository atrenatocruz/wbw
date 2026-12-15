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

export async function removeItem(id) {
  if (!sb) return writeLocal(readLocal().filter((r) => r.id !== id))
  const { error } = await sb.from('items').delete().eq('id', id)
  if (error) throw error
}

export function subscribe(onChange) {
  if (!sb) return () => {}
  const ch = sb
    .channel('items')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, onChange)
    .subscribe()
  return () => sb.removeChannel(ch)
}
