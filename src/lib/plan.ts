import { t } from './i18n'
// Decides, before anything is saved, which rows are pharmacies we already know.
import type { ImportRow } from './importer'
import type { Dataset, DutyShift, Pharmacy } from './types'
import { normalizeName, samePhone, similarity } from './text'

export interface ImportPlan {
  importId: string
  fileName: string
  city: string
  newPharmacies: Pharmacy[]
  updatedPharmacies: Pharmacy[]
  newShifts: DutyShift[]
  duplicateShifts: number
  warnings: (() => string)[]
}

const key = (s: string) => normalizeName(s)
export const newId = () => crypto.randomUUID()

export function planImport(data: Dataset, rows: ImportRow[], fileName: string): ImportPlan {
  const importId = newId()
  const warnings: (() => string)[] = []
  const known: Pharmacy[] = data.pharmacies.map((p) => ({ ...p, phones: [...p.phones] }))
  const created = new Set<string>(), updated = new Set<string>()
  const shiftKeys = new Set(data.shifts.map((s) => `${s.pharmacy_id}|${s.week_start}|${s.week_end}|${s.shift}`))
  const newShifts: DutyShift[] = []
  let duplicateShifts = 0

  for (const r of rows) {
    const inCity = known.filter((p) => key(p.city) === key(r.city))
    const phoneHits = inCity.filter((p) => p.phones.some((a) => r.phones.some((b) => samePhone(a, b))))
    const names = (p: Pharmacy) => [p.name, ...p.aliases]
    let hit = phoneHits.find((p) => names(p).some((n) => similarity(n, r.name) >= 0.6))
    if (!hit) {
      const sameName = inCity.filter((p) => names(p).some((n) => key(n) === key(r.name)) && key(p.area) === key(r.area))
      if (sameName.length === 1) {
        hit = sameName[0]
        if (r.phones.length && hit.phones.length && !phoneHits.includes(hit))
          warnings.push(() => t('warn_new_phone', { line: r.line, name: r.name }))
      }
    }
    if (!hit) {
      if (phoneHits.length)
        warnings.push(() => t('warn_shared', { line: r.line, name: r.name, other: phoneHits[0].name }))
      hit = {
        id: newId(), city: r.city, area: r.area, name: r.name, name_ar: r.name_ar, address: r.address,
        phones: [...r.phones], aliases: [...r.aliases], notes: r.notes, match_status: 'unchecked',
        external_id: '', external_name: '', import_id: importId,
      }
      known.push(hit)
      created.add(hit.id)
    } else {
      let changed = false
      for (const ph of r.phones) if (!hit.phones.some((a) => samePhone(a, ph))) { hit.phones.push(ph); changed = true }
      if (!hit.address && r.address) { hit.address = r.address; changed = true }
      if (!hit.name_ar && r.name_ar) { hit.name_ar = r.name_ar; changed = true }
      if (key(hit.name) !== key(r.name) && !hit.aliases.some((a) => key(a) === key(r.name))) {
        hit.aliases = [...hit.aliases, r.name]; changed = true
      }
      for (const a of r.aliases) if (!hit.aliases.some((x) => key(x) === key(a))) { hit.aliases = [...hit.aliases, a]; changed = true }
      if (changed && !created.has(hit.id)) updated.add(hit.id)
    }
    if (!r.phones.length && created.has(hit.id)) warnings.push(() => t('warn_no_phone', { line: r.line, name: r.name }))

    const k = `${hit.id}|${r.week_start}|${r.week_end}|${r.shift}`
    if (shiftKeys.has(k)) duplicateShifts++
    else {
      shiftKeys.add(k)
      newShifts.push({ id: newId(), pharmacy_id: hit.id, import_id: importId, week_start: r.week_start, week_end: r.week_end, shift: r.shift })
    }
  }
  return {
    importId, fileName, city: [...new Set(rows.map((r) => r.city))].join(', '),
    newPharmacies: known.filter((p) => created.has(p.id)),
    updatedPharmacies: known.filter((p) => updated.has(p.id)),
    newShifts, duplicateShifts, warnings,
  }
}
