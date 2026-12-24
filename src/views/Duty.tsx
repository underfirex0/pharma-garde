import { t } from '../lib/i18n'
import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { SHIFTS, type Dataset, type Pharmacy, type Shift } from '../lib/types'
import { dayLabel, daysOf, fullDay, isOpenNow, isPartWeek, moroccoNow, periodOf, weekLabel } from '../lib/duty'
import { downloadXlsx } from '../lib/export'
import { formatPhone } from '../lib/text'
import { Empty, Phone, ShiftTag } from './shared'

export default function Duty({ data, city, open, onImport }: {
  data: Dataset; city: string; open: (id: string) => void; onImport: () => void
}) {
  const now = moroccoNow()
  const byId = useMemo(() => new Map(data.pharmacies.map((p) => [p.id, p])), [data])
  const cityShifts = useMemo(() => data.shifts.filter((s) => byId.get(s.pharmacy_id)?.city === city), [data, city, byId])
  const weeks = useMemo(() => [...new Set(cityShifts.map(periodOf))].sort(), [cityShifts])
  const current = weeks.find((w) => { const [a, b] = w.split('|'); return now.date >= a && now.date <= b })

  const [picked, setPicked] = useState('')
  const [shift, setShift] = useState<Shift | ''>('')
  const [onlyOpen, setOnlyOpen] = useState(false)
  const [pickedDay, setPickedDay] = useState<string>()
  const week = weeks.includes(picked) ? picked : current ?? weeks.find((w) => w.split('|')[0] > now.date) ?? weeks.at(-1) ?? ''

  if (!week) return (
    <Empty title={t('no_weeks')}>
      <p>{t('no_weeks_text')}</p>
      <button className="primary" onClick={onImport}>{t('import_file')}</button>
    </Empty>
  )

  const [start, end] = week.split('|')
  const openShifts = cityShifts.filter((s) => isOpenNow(s, now))
  // "open now" ignores the week tabs: after midnight it can belong to last week
  const inPeriod = cityShifts.filter((s) => periodOf(s) === week)
  const days = [...new Set(inPeriod.flatMap(daysOf))].sort()
  // daily rosters open on today; '' means the whole week
  const day = pickedDay !== undefined && (pickedDay === '' || days.includes(pickedDay)) ? pickedDay : days.includes(now.date) ? now.date : ''
  const pool = onlyOpen ? openShifts : inPeriod.filter((s) => !day || !isPartWeek(s) || (s.week_start <= day && day <= s.week_end))
  const rows = pool.filter((s) => !shift || s.shift === shift)
    .map((s) => ({ s, p: byId.get(s.pharmacy_id)! }))
  const areas = new Map<string, typeof rows>()
  const byDate = days.length > 0 && !day && !onlyOpen // a whole week reads best date by date; one day, by area
  for (const r of [...rows].sort((a, b) => (byDate ? a.s.week_start.localeCompare(b.s.week_start) : 0))) {
    const span = r.s.week_start === r.s.week_end ? fullDay(r.s.week_start) : `${fullDay(r.s.week_start)} – ${fullDay(r.s.week_end)}`
    const heading = byDate ? span : r.p.area
    areas.set(heading, [...(areas.get(heading) ?? []), r])
  }
  const order = SHIFTS.map((x) => x.id)
  const showNow = onlyOpen || week === current

  const exportWeek = () => downloadXlsx(
    `garde-${city}-${onlyOpen ? 'now' : day || start}.xlsx`,
    [t('col_area'), t('col_pharmacy'), t('col_hours'), t('col_phone'), t('col_address'), t('col_from'), t('col_to')],
    rows.map(({ s, p }) => [p.area, p.name, t(`shift_${s.shift}`), p.phones.map(formatPhone).join(' / '), p.address, s.week_start, s.week_end]),
  )

  return (
    <>
      <div className="toolbar">
        <div className="weeks" role="tablist" aria-label={t('duty_week')}>
          {weeks.map((w) => {
            const [a, b] = w.split('|')
            return (
              <button key={w} role="tab" aria-selected={!onlyOpen && w === week}
                onClick={() => { setPicked(w); setPickedDay(undefined); setOnlyOpen(false) }}>
                {weekLabel(a, b)}{w === current && <i>{t('this_week')}</i>}
              </button>
            )
          })}
        </div>
        <div className="actions">
          {current && (
            <button className={onlyOpen ? 'toggle on' : 'toggle'} aria-pressed={onlyOpen} onClick={() => setOnlyOpen(!onlyOpen)}>
              <span className="pulse" />{t('open_now', { n: openShifts.length })}
            </button>
          )}
          <button onClick={exportWeek}><Download size={15} />{t('export_list')}</button>
        </div>
      </div>

      {days.length > 0 && !onlyOpen && (
        <div className="weeks days" role="tablist" aria-label={t('duty_day')}>
          <button role="tab" aria-selected={!day} onClick={() => setPickedDay('')}>{t('whole_week')}</button>
          {days.map((d) => (
            <button key={d} role="tab" aria-selected={d === day} onClick={() => setPickedDay(d)}>
              {dayLabel(d)}{d === now.date && <i>{t('today')}</i>}
            </button>
          ))}
        </div>
      )}

      <section className="clock" aria-label={t('filter_hours')}>
        <div className="lane axis" aria-hidden>
          <span />
          <div className="track">{[0, 9, 12, 18, 21, 24].map((h) => <b key={h} style={{ left: `${(h / 24) * 100}%` }}>{String(h % 24).padStart(2, '0')}h</b>)}</div>
          <span />
        </div>
        {SHIFTS.map((x) => {
          const n = pool.filter((s) => s.shift === x.id).length
          if (!n && shift !== x.id) return null
          return (
            <button key={x.id} className={`lane s-${x.id}`} aria-pressed={shift === x.id}
              data-dim={shift && shift !== x.id ? true : undefined}
              onClick={() => setShift(shift === x.id ? '' : x.id)}>
              <span className="lane-name"><strong>{t(`shift_${x.id}`)}</strong><small>{x.hours || t('all_day')}</small></span>
              <span className="track">
                {x.spans.map(([a, b]) => <em key={a} style={{ left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%` }} />)}
                {showNow && <u style={{ left: `${(now.hour / 24) * 100}%` }} />}
              </span>
              <span className="count">{n}</span>
            </button>
          )
        })}
      </section>

      {!rows.length && <Empty title={t('nobody')}><p>{t('nobody_text')}</p></Empty>}

      {[...areas].map(([area, list]) => (
        <section className="area" key={area}>
          <h2>{area}<small>{list.length}</small></h2>
          <ul>
            {list.sort((a, b) => order.indexOf(a.s.shift) - order.indexOf(b.s.shift) || a.p.name.localeCompare(b.p.name))
              .map(({ s, p }: { s: (typeof rows)[number]['s']; p: Pharmacy }) => (
                <li key={s.id} onClick={() => open(p.id)}>
                  <div className="who">
                    <button className="link" dir="auto">{p.name}</button>
                    <p dir="auto">{p.address || p.name_ar}</p>
                  </div>
                  <ShiftTag shift={s.shift} />
                  <div className="nums">{p.phones.length ? p.phones.map((n) => <Phone key={n} value={n} />) : <span className="missing">{t('no_phone')}</span>}</div>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  )
}
