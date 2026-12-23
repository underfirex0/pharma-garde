// Server-side bridge to your pharmacy database. The API key never reaches the browser.
// Once your API documentation is known, only `toCandidates` and the request headers should need changes.
import { createClient } from '@supabase/supabase-js'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function toCandidates(body: any) {
  const list = Array.isArray(body) ? body : body?.data ?? body?.results ?? body?.items ?? []
  return list.map((x: any) => ({
    id: String(x.id ?? x._id ?? x.code ?? ''),
    name: String(x.name ?? x.nom ?? x.pharmacy_name ?? ''),
    phones: [x.phone, x.telephone, x.tel, x.gsm, ...(x.phones ?? [])].filter(Boolean).map(String),
    city: x.city ?? x.ville,
  }))
}

export async function GET(request: Request) {
  const env = process.env
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) return json(503, { error: 'Supabase is not configured' })

  // Only signed-in people from the allow list may search your database.
  const token = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return json(401, { error: 'Sign in first' })
  const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: user } = await sb.auth.getUser(token)
  const { data: allowed } = await sb.from('app_users').select('user_id').eq('user_id', user.user?.id ?? '').maybeSingle()
  if (!allowed) return json(403, { error: 'This account has no access' })

  const params = new URL(request.url).searchParams
  const phone = params.get('phone'), q = params.get('q'), city = params.get('city') ?? ''
  const template = phone ? env.REGISTRY_PHONE_URL : env.REGISTRY_NAME_URL
  if (params.has('status')) return json(200, { configured: Boolean(env.REGISTRY_NAME_URL && env.REGISTRY_PHONE_URL) })
  if (!template) return json(501, { error: 'Your database API is not connected yet' })
  if (!phone && !q) return json(400, { error: 'Give ?phone= or ?q=' })

  const url = template
    .replace('{phone}', encodeURIComponent(phone ?? ''))
    .replace('{q}', encodeURIComponent(q ?? ''))
    .replace('{city}', encodeURIComponent(city))
  const res = await fetch(url, {
    headers: env.REGISTRY_API_KEY ? { Authorization: `Bearer ${env.REGISTRY_API_KEY}` } : {},
  })
  if (!res.ok) return json(502, { error: `Your database API answered ${res.status}` })
  return json(200, toCandidates(await res.json()))
}
