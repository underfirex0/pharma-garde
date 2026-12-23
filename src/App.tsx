import { useCallback, useEffect, useState } from 'react'
import { CalendarClock, Cross, FileUp, Link2, Search, Store as StoreIcon } from 'lucide-react'
import type { Dataset, Pharmacy } from './lib/types'
import type { ImportPlan } from './lib/plan'
import { store, supabase } from './lib/store'
import Duty from './views/Duty'
import Pharmacies from './views/Pharmacies'
import Matching from './views/Matching'
import Imports from './views/Imports'
import Drawer from './views/Drawer'
import Login from './views/Login'

const PAGES = [
  { id: 'duty', label: 'Duty board', icon: CalendarClock },
  { id: 'pharmacies', label: 'Pharmacies', icon: StoreIcon },
  { id: 'matching', label: 'Matching', icon: Link2 },
  { id: 'imports', label: 'Imports', icon: FileUp },
] as const
type Page = (typeof PAGES)[number]['id']

export default function App() {
  const [signedIn, setSignedIn] = useState<boolean | undefined>(supabase ? undefined : true)
  const [userId, setUserId] = useState('')
  const [allowed, setAllowed] = useState(true)
  const [data, setData] = useState<Dataset>()
  const [error, setError] = useState('')
  const [page, setPage] = useState<Page>('duty')
  const [city, setCity] = useState('')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState('')

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSignedIn(!!s); setUserId(s?.user.id ?? '') })
    return () => data.subscription.unsubscribe()
  }, [])

  const reload = useCallback(async () => {
    try { setData(await store.load()); setError('') } catch (e) { setError((e as Error).message) }
  }, [])
  useEffect(() => {
    if (!signedIn) return
    reload()
    if (supabase && userId)
      supabase.from('app_users').select('user_id').eq('user_id', userId).then(({ data }) => setAllowed(!!data?.length))
  }, [signedIn, userId, reload])

  if (signedIn === false) return <Login />
  if (!allowed) return (
    <div className="login"><h1>Almost there</h1><p>This account is not allowed yet. In Supabase, open SQL Editor and run:</p>
      <pre>insert into app_users values ('{userId}');</pre><button onClick={() => location.reload()}>I ran it</button></div>
  )
  if (!data) return <p className="loading">{error || 'Loading…'}</p>

  const cities = [...new Set(data.pharmacies.map((p) => p.city))].sort()
  const activeCity = cities.includes(city) ? city : cities[0] ?? ''
  const open = data.pharmacies.find((p) => p.id === openId)

  const save = async (p: Pharmacy) => {
    try {
      await store.savePharmacy(p)
      setData((d) => d && { ...d, pharmacies: d.pharmacies.map((x) => (x.id === p.id ? p : x)) })
      setError('')
    } catch (e) { setError(`Not saved. ${(e as Error).message}`); throw e }
  }
  const apply = async (plan: ImportPlan) => { await store.applyImport(plan); await reload() }
  const undo = async (id: string) => { await store.deleteImport(id); await reload() }
  const shown: Page = !data.pharmacies.length && !data.imports.length ? 'imports' : page

  return (
    <div className="app">
      <nav>
        <div className="brand"><span><Cross size={16} strokeWidth={3} /></span>Duty desk</div>
        {PAGES.map(({ id, label, icon: Icon }) => (
          <button key={id} aria-current={shown === id ? 'page' : undefined} onClick={() => setPage(id)}><Icon size={17} />{label}</button>
        ))}
        <footer>
          {store.kind === 'supabase'
            ? <button onClick={() => supabase!.auth.signOut()}>Sign out</button>
            : <p>Saved in this browser only. Connect Supabase to share it.</p>}
        </footer>
      </nav>
      <main>
        <header className="top">
          <h1>{PAGES.find((p) => p.id === shown)!.label}</h1>
          {cities.length > 0 && (
            <select className="city" value={activeCity} onChange={(e) => setCity(e.target.value)} aria-label="City">
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select>
          )}
          {cities.length > 0 && shown !== 'pharmacies' && (
            <label className="find"><Search size={15} />
              <input placeholder="Find a pharmacy" aria-label="Find a pharmacy"
                onKeyDown={(e) => { if (e.key === 'Enter' && e.currentTarget.value) { setQuery(e.currentTarget.value); setPage('pharmacies') } }} />
            </label>
          )}
        </header>
        {error && <p className="notice bad" role="alert">{error}</p>}
        {shown === 'duty' && <Duty key={activeCity} data={data} city={activeCity} open={setOpenId} onImport={() => setPage('imports')} />}
        {shown === 'pharmacies' && <Pharmacies data={data} city={activeCity} query={query} setQuery={setQuery} open={setOpenId} />}
        {shown === 'matching' && <Matching data={data} city={activeCity} open={setOpenId} save={save} />}
        {shown === 'imports' && <Imports data={data} apply={apply} undo={undo} done={(c) => { setCity(c); setPage('duty') }} />}
      </main>
      {open && <Drawer key={open.id} pharmacy={open} data={data} close={() => setOpenId('')} save={save} />}
    </div>
  )
}
