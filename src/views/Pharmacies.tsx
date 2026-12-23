import { t } from '../lib/i18n'
import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import type { Dataset, MatchStatus, Pharmacy } from '../lib/types'
import { formatPhone, normalizeName, phoneKey, similarity, skeleton } from '../lib/text'
import { downloadXlsx } from '../lib/export'
import { Empty, Phone, STATUSES, statusLabel, StatusTag } from './shared'

/** Name (any spelling), Arabic, address or phone digits. Best hits first. */
export function search(list: Pharmacy[], query: string): Pharmacy[] {
  const q = query.trim()
  if (!q) return [...list].sort((a, b) => a.name.localeCompare(b.name))
  if (/^[+\d\s.\-()]{3,}$/.test(q)) {
    const digits = q.replace(/\D/g, ''), key = phoneKey(q)
    return list.filter((p) => p.phones.some((n) => n.includes(digits) || phoneKey(n) === key || (digits.length >= 6 && phoneKey(n).endsWith(digits))))
  }
  const nq = normalizeName(q), sq = skeleton(q)
  return list.map((p) => {
    const names = [p.name, p.name_ar, ...p.aliases].filter(Boolean)
    let s = 0
    for (const n of names) {
      if (normalizeName(n).includes(nq)) s = Math.max(s, 1.1)
      else if (sq.length > 2 && skeleton(n).includes(sq)) s = Math.max(s, 1)
      else s = Math.max(s, similarity(n, q))
    }
    if (nq.length > 3 && normalizeName(p.address).includes(nq)) s = Math.max(s, 0.7)
    return { p, s }
  }).filter((x) => x.s >= 0.55).sort((a, b) => b.s - a.s).map((x) => x.p)
}

export default function Pharmacies({ data, city, query, setQuery, open }: {
  data: Dataset; city: string; query: string; setQuery: (q: string) => void; open: (id: string) => void
}) {
  const [area, setArea] = useState('')
  const [status, setStatus] = useState<MatchStatus | ''>('')
  const inCity = useMemo(() => data.pharmacies.filter((p) => p.city === city), [data, city])
  const areas = [...new Set(inCity.map((p) => p.area))].sort()
  const list = search(inCity, query).filter((p) => (!area || p.area === area) && (!status || p.match_status === status))

  return (
    <>
      <div className="toolbar">
        <div className="actions">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search_ph')} aria-label={t('search_label')} />
          <select value={area} onChange={(e) => setArea(e.target.value)} aria-label={t('area')}>
            <option value="">{t('all_areas')}</option>{areas.map((a) => <option key={a}>{a}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value as MatchStatus | '')} aria-label={t('match_status')}>
            <option value="">{t('any_status')}</option>{STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>
        <div className="actions">
          <span className="muted">{t('count_of', { n: list.length, total: inCity.length })}</span>
          <button onClick={() => downloadXlsx(`pharmacies-${city}.xlsx`, [t('col_pharmacy'), t('col_arabic'), t('col_area'), t('col_phone'), t('col_address'), t('col_status'), t('col_db_id')],
            list.map((p) => [p.name, p.name_ar, p.area, p.phones.map(formatPhone).join(' / '), p.address, statusLabel(p.match_status), p.external_id]))}>
            <Download size={15} />{t('export_list')}
          </button>
        </div>
      </div>
      {!list.length ? <Empty title={t('no_pharmacy')}><p>{t('no_pharmacy_text')}</p></Empty> : (
        <div className="sheet">
          <table>
            <thead><tr><th>{t('col_pharmacy')}</th><th>{t('col_area')}</th><th>{t('col_phone')}</th><th>{t('col_status')}</th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} onClick={() => open(p.id)}>
                  <td><button className="link" dir="auto">{p.name}</button><p dir="auto">{p.address || p.name_ar}</p></td>
                  <td>{p.area}</td>
                  <td>{p.phones.length ? p.phones.map((n) => <Phone key={n} value={n} />) : <span className="missing">{t('no_phone')}</span>}</td>
                  <td><StatusTag status={p.match_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
