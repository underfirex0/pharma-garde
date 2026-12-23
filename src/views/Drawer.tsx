import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Dataset, MatchStatus, Pharmacy } from '../lib/types'
import { nameVariants } from '../lib/text'
import { longDate } from '../lib/duty'
import { STATUS, ShiftTag } from './shared'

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
        <header><h2 dir="auto">{pharmacy.name}</h2><button type="button" className="icon" onClick={close} aria-label="Close"><X size={18} /></button></header>
        <div className="body">
          <label>Name<input value={form.name} onChange={set('name')} required dir="auto" /></label>
          <label>Arabic name<input value={form.name_ar} onChange={set('name_ar')} dir="auto" /></label>
          <label>Area<input value={form.area} onChange={set('area')} /></label>
          <label>Address<textarea rows={2} value={form.address} onChange={set('address')} dir="auto" /></label>
          <label>Phone numbers<input value={phones} onChange={(e) => { setPhones(e.target.value); setSaved(false) }} placeholder="Separate with commas" /></label>
          <label>Other names used for it<input value={aliases} onChange={(e) => { setAliases(e.target.value); setSaved(false) }} placeholder="Separate with commas" dir="auto" /></label>
          <label>Notes<textarea rows={2} value={form.notes} onChange={set('notes')} /></label>

          <fieldset>
            <legend>In your database</legend>
            <label>Status<select value={form.match_status} onChange={(e) => { setForm({ ...form, match_status: e.target.value as MatchStatus }); setSaved(false) }}>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
            <label>Database ID<input value={form.external_id} onChange={set('external_id')} /></label>
            <label>Name in the database<input value={form.external_name} onChange={set('external_name')} dir="auto" /></label>
          </fieldset>

          <h3>Spellings the search will try</h3>
          <p className="chips">{variants.map((v) => <span key={v} dir="auto">{v}</span>)}</p>

          <h3>Duty weeks</h3>
          <ul className="history">
            {duty.map((s) => <li key={s.id}>{longDate(s.week_start)} to {longDate(s.week_end)}<ShiftTag shift={s.shift} /></li>)}
          </ul>
        </div>
        <footer><button className="primary">{saved ? 'Saved' : 'Save changes'}</button></footer>
      </form>
    </dialog>
  )
}
