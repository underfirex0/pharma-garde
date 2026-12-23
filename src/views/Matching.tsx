import { t } from '../lib/i18n'
import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import type { Dataset, MatchStatus, Pharmacy } from '../lib/types'
import { matchPharmacy } from '../lib/match'
import { apiRegistry, registryConfigured } from '../lib/registry'
import { formatPhone, nameVariants } from '../lib/text'
import { downloadXlsx } from '../lib/export'
import { Empty, Phone, STATUSES, statusLabel } from './shared'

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
      setProgress(t('searching', { i: i + 1, n: todo.length, name: todo[i].name }))
      try {
        const r = await matchPharmacy(todo[i], apiRegistry)
        await save({ ...todo[i], match_status: r.status, external_id: r.best?.id ?? '', external_name: r.best?.name ?? '' })
      } catch (e) { setError(t('stopped', { name: todo[i].name, error: (e as Error).message })); break }
    }
    setProgress('')
  }

  if (!inCity.length) return <Empty title={t('nothing_match')}><p>{t('import_first')}</p></Empty>

  return (
    <>
      {!ready && (
        <p className="notice">{t('api_waiting')}</p>
      )}
      <div className="toolbar">
        <div className="weeks" role="tablist" aria-label={t('match_status')}>
          {STATUSES.map((s) => (
            <button key={s} role="tab" aria-selected={tab === s} onClick={() => setTab(s)}>
              {statusLabel(s)}<i>{inCity.filter((p) => p.match_status === s).length}</i>
            </button>
          ))}
        </div>
        <div className="actions">
          <button onClick={() => downloadXlsx(`search-list-${city}-${tab}.xlsx`, [t('col_pharmacy'), t('col_phone'), t('col_variants'), t('col_area'), t('col_db_id')],
            list.map((p) => [p.name, p.phones.map(formatPhone).join(' / '), nameVariants(p.name, p.aliases).join(' | '), p.area, p.external_id]))}>
            <Download size={15} />{t('export_search')}
          </button>
          {progress
            ? <button onClick={() => { stop.current = true }}>{t('stop')}</button>
            : <button className="primary" disabled={!ready || !list.length} onClick={run}>{t('search_these', { n: list.length })}</button>}
        </div>
      </div>
      {progress && <p className="notice" role="status">{progress}</p>}
      {error && <p className="notice bad" role="alert">{error}</p>}
      {!list.length ? <Empty title={t('nothing_under', { status: statusLabel(tab) })} /> : (
        <div className="sheet">
          <table>
            <thead><tr><th>{t('th_spellings')}</th><th>{t('th_phone_first')}</th><th>{t('in_db')}</th><th><span className="sr">{t('mark')}</span></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} onClick={() => open(p.id)}>
                  <td><button className="link">{p.name}</button><p className="chips">{nameVariants(p.name, p.aliases, 5).map((v) => <span key={v}>{v}</span>)}</p></td>
                  <td>{p.phones.length ? p.phones.map((n) => <Phone key={n} value={n} />) : <span className="missing">{t('no_phone')}</span>}</td>
                  <td>{p.external_name || p.external_id || <span className="muted">{t('nothing_yet')}</span>}</td>
                  <td className="mark" onClick={(e) => e.stopPropagation()}>
                    {tab !== 'matched' && <button onClick={() => save({ ...p, match_status: 'matched' })}>{statusLabel('matched')}</button>}
                    {tab !== 'not_found' && <button onClick={() => save({ ...p, match_status: 'not_found', external_id: '', external_name: '' })}>{statusLabel('not_found')}</button>}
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
