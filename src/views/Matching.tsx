import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import type { Dataset, MatchStatus, Pharmacy } from '../lib/types'
import { matchPharmacy } from '../lib/match'
import { apiRegistry, registryConfigured } from '../lib/registry'
import { formatPhone, nameVariants } from '../lib/text'
import { downloadXlsx } from '../lib/export'
import { Empty, Phone, STATUS } from './shared'

export default function Matching({ data, city, open, save }: {
  data: Dataset; city: string; open: (id: string) => void; save: (p: Pharmacy) => Promise<void>
}) {
  const [tab, setTab] = useState<MatchStatus>('unchecked')
  const [ready, setReady] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const stop = useRef(false)
  useEffect(() => { registryConfigured().then(setReady); return () => { stop.current = true } }, [])

  const inCity = data.pharmacies.filter((p) => p.city === city)
  const list = inCity.filter((p) => p.match_status === tab).sort((a, b) => a.name.localeCompare(b.name))

  const run = async () => {
    stop.current = false; setError('')
    const todo = list
    for (let i = 0; i < todo.length && !stop.current; i++) {
      setProgress(`Searching ${i + 1} of ${todo.length}: ${todo[i].name}`)
      try {
        const r = await matchPharmacy(todo[i], apiRegistry)
        await save({ ...todo[i], match_status: r.status, external_id: r.best?.id ?? '', external_name: r.best?.name ?? '' })
      } catch (e) { setError(`Stopped at ${todo[i].name}. ${(e as Error).message}`); break }
    }
    setProgress('')
  }

  if (!inCity.length) return <Empty title="Nothing to match yet"><p>Import a duty file first.</p></Empty>

  return (
    <>
      {!ready && (
        <p className="notice">Bulk search is waiting for your database API. Until then, search your database yourself with the phone and spellings below, then mark each pharmacy.</p>
      )}
      <div className="toolbar">
        <div className="weeks" role="tablist" aria-label="Match status">
          {(Object.keys(STATUS) as MatchStatus[]).map((s) => (
            <button key={s} role="tab" aria-selected={tab === s} onClick={() => setTab(s)}>
              {STATUS[s]}<i>{inCity.filter((p) => p.match_status === s).length}</i>
            </button>
          ))}
        </div>
        <div className="actions">
          <button onClick={() => downloadXlsx(`search-list-${city}-${tab}.xlsx`, ['Pharmacy', 'Phone', 'Spellings (variants)', 'Area', 'Database ID'],
            list.map((p) => [p.name, p.phones.map(formatPhone).join(' / '), nameVariants(p.name, p.aliases).join(' | '), p.area, p.external_id]))}>
            <Download size={15} />Export search list
          </button>
          {progress
            ? <button onClick={() => { stop.current = true }}>Stop</button>
            : <button className="primary" disabled={!ready || !list.length} onClick={run}>Search these {list.length}</button>}
        </div>
      </div>
      {progress && <p className="notice" role="status">{progress}</p>}
      {error && <p className="notice bad" role="alert">{error}</p>}
      {!list.length ? <Empty title={`Nothing under “${STATUS[tab]}”`} /> : (
        <div className="sheet">
          <table>
            <thead><tr><th>Pharmacy and spellings</th><th>Phone first</th><th>In your database</th><th><span className="sr">Mark</span></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} onClick={() => open(p.id)}>
                  <td><button className="link">{p.name}</button><p className="chips">{nameVariants(p.name, p.aliases, 5).map((v) => <span key={v}>{v}</span>)}</p></td>
                  <td>{p.phones.length ? p.phones.map((n) => <Phone key={n} value={n} />) : <span className="missing">No phone</span>}</td>
                  <td>{p.external_name || p.external_id || <span className="muted">Nothing yet</span>}</td>
                  <td className="mark" onClick={(e) => e.stopPropagation()}>
                    {tab !== 'matched' && <button onClick={() => save({ ...p, match_status: 'matched' })}>Matched</button>}
                    {tab !== 'not_found' && <button onClick={() => save({ ...p, match_status: 'not_found', external_id: '', external_name: '' })}>Not found</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
