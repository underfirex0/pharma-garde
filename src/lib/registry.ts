import { supabase } from './store'
import type { Registry } from './match'

async function call(params: Record<string, string>) {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token
  if (!token) throw new Error('Sign in first')
  const res = await fetch('/api/registry?' + new URLSearchParams(params), { headers: { authorization: `Bearer ${token}` } })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `Search failed (${res.status})`)
  return body
}
export const registryConfigured = async (): Promise<boolean> => {
  try { return (await call({ status: '1' })).configured } catch { return false }
}
export const apiRegistry: Registry = {
  byPhone: (phone, city) => call({ phone, city }),
  byName: (q, city) => call({ q, city }),
}
