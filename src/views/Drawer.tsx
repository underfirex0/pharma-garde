import { t } from '../lib/i18n'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Dataset, MatchStatus, Pharmacy } from '../lib/types'
import { nameVariants } from '../lib/text'
import { longDate } from '../lib/duty'
import { STATUSES, statusLabel, ShiftTag } from './shared'

const split = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)

export default function Drawer({ pharmacy, data, close, save }: {
  pharmacy: Pharmacy; data: Dataset; close: () => void; save: (p: Pharmacy) => Promise<void>
}) {
  const [form, setForm] = useState(pharmacy)
  const [phones, setPhones] = useState(pharmacy.phones.join(', '))
  const [aliases, setAliases] = useState(pharmacy.aliases.join(', '))
  const [saved, setSaved] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])

  const set = (k: keyof Pharmacy) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [k]: e.target.value }); setSaved(false)
  }
  const duty = data.shifts.filter((s) => s.pharmacy_id === pharmacy.id).sort((a, b) => a.week_start.localeCompare(b.week_start))
  const variants = nameVariants(form.name, form.name_ar ? [...split(aliases), form.name_ar] : split(aliases))

  return (
    <dialog ref={dialog} className="drawer" onClose={close} onClick={(e) => e.target === dialog.current && close()}>
      <form onSubmit={async (e) => {
        e.preventDefault()
        await save({ ...form, phones: split(phones).map((p) => p.replace(/[^\d+]/g, '')).filter(Boolean), aliases: split(aliases) })
        setSaved(true)
      }}>
        <header><h2 dir="auto">{pharmacy.name}</h2><button type="button" className="icon" onClick={close} aria-label={t('close')}><X size={18} /></button></header>
        <div className="body">
          <label>{t('name')}<input value={form.name} onChange={set('name')} required dir="auto" /></label>
          <label>{t('col_arabic')}<input value={form.name_ar} onChange={set('name_ar')} dir="auto" /></label>
          <label>{t('area')}<input value={form.area} onChange={set('area')} /></label>
          <label>{t('address')}<textarea rows={2} value={form.address} onChange={set('address')} dir="auto" /></label>
          <label>{t('phones')}<input value={phones} onChange={(e) => { setPhones(e.target.value); setSaved(false) }} placeholder={t('commas')} /></label>
          <label>{t('other_names')}<input value={aliases} onChange={(e) => { setAliases(e.target.value); setSaved(false) }} placeholder={t('commas')} dir="auto" /></label>
          <label>{t('notes')}<textarea rows={2} value={form.notes} onChange={set('notes')} /></label>

          <fieldset>
            <legend>{t('in_db')}</legend>
            <label>{t('col_status')}<select value={form.match_status} onChange={(e) => { setForm({ ...form, match_status: e.target.value as MatchStatus }); setSaved(false) }}>
              {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </select></label>
            <label>{t('col_db_id')}<input value={form.external_id} onChange={set('external_id')} /></label>
            <label>{t('db_name')}<input value={form.external_name} onChange={set('external_name')} dir="auto" /></label>
          </fieldset>

          <h3>{t('will_try')}</h3>
          <p className="chips">{variants.map((v) => <span key={v} dir="auto">{v}</span>)}</p>

          <h3>{t('duty_weeks')}</h3>
          <ul className="history">
            {duty.map((s) => <li key={s.id}>{s.week_start === s.week_end ? longDate(s.week_start) : t('to', { a: longDate(s.week_start), b: longDate(s.week_end) })}<ShiftTag shift={s.shift} /></li>)}
          </ul>
        </div>
        <footer><button className="primary">{saved ? t('saved') : t('save')}</button></footer>
      </form>
    </dialog>
  )
}
