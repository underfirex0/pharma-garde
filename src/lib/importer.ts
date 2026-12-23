import { t } from './i18n'
// Turns a spreadsheet (xlsx / csv) into validated rows. No database work here.
import type { Shift } from './types'

export interface ImportRow {
  line: number
  city: string; area: string; week_start: string; week_end: string; shift: Shift
  name: string; name_ar: string; aliases: string[]; address: string; phones: string[]; notes: string
}
export interface ParsedFile { rows: ImportRow[]; errors: { line: number; message: () => string }[] }

const HEADERS: Record<string, string[]> = {
  city: ['city', 'ville', 'المدينة'],
  area: ['area', 'quartier', 'secteur', 'arrondissement', 'prefecture', 'zone'],
  week_start: ['week_start', 'du', 'date_debut', 'start'],
  week_end: ['week_end', 'au', 'date_fin', 'end'],
  shift: ['shift', 'horaire', 'garde', 'hours'],
  name: ['name', 'pharmacie', 'nom', 'pharmacy'],
  name_ar: ['name_ar', 'nom_arabe', 'الاسم'],
  aliases: ['aliases', 'autres_noms'],
  address: ['address', 'adresse', 'العنوان'],
  phone: ['phone', 'telephone', 'tel', 'gsm', 'الهاتف'],
  phone_2: ['phone_2', 'telephone_2', 'tel_2'],
  notes: ['notes', 'remarques'],
}
const clean = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const headerKey = (s: unknown) =>
  clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ -]+/g, '_')

export function toDate(v: unknown): string | null {
  if (v instanceof Date && !isNaN(+v)) return v.toISOString().slice(0, 10)
  const s = clean(v)
  let y = 0, m = 0, d = 0
  let r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (r) [y, m, d] = [+r[1], +r[2], +r[3]]
  else if ((r = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{2}|\d{4})$/)))
    [d, m, y] = [+r[1], +r[2], r[3].length === 2 ? 2000 + +r[3] : +r[3]]
  else return null
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : null
}

export function toShift(v: unknown): Shift | null {
  const s = clean(v).toUpperCase().replace(/\s/g, '')
  if (['DAY', 'JOUR', '9-21', '09-21'].includes(s)) return 'DAY'
  if (['EXTENDED', '9-00', '9-24', '09-00', 'MINUIT'].includes(s)) return 'EXTENDED'
  if (['FULL', '24H', '24/24', '24H/24', '24H/24H'].includes(s)) return 'FULL'
  if (['NIGHT', 'NUIT', '21-9', '21-09'].includes(s)) return 'NIGHT'
  return null
}

export function parseTable(table: unknown[][]): ParsedFile {
  const errors: ParsedFile['errors'] = []
  const head = (table[0] ?? []).map(headerKey)
  const col: Record<string, number> = {}
  for (const [key, names] of Object.entries(HEADERS)) col[key] = head.findIndex((h) => names.includes(h))
  const missing = ['city', 'week_start', 'week_end', 'shift', 'name'].filter((k) => col[k] < 0)
  if (missing.length) return { rows: [], errors: [{ line: 1, message: () => t('missing_cols', { list: missing.join(', ') }) }] }

  const rows: ImportRow[] = []
  table.slice(1).forEach((r, i) => {
    const line = i + 2
    const get = (k: string) => (col[k] < 0 ? '' : clean(r[col[k]]))
    if (!r.some((c) => clean(c))) return
    const week_start = toDate(r[col.week_start]), week_end = toDate(r[col.week_end]), shift = toShift(get('shift'))
    const bad = [
      !get('city') && (() => t('city_empty')),
      !get('name') && (() => t('name_empty')),
      !week_start && (() => t('bad_start', { v: get('week_start') })),
      !week_end && (() => t('bad_end', { v: get('week_end') })),
      week_start && week_end && week_end < week_start && (() => t('end_before')),
      !shift && (() => t('bad_shift', { v: get('shift') })),
    ].filter((x): x is () => string => typeof x === 'function')
    if (bad.length) return void errors.push({ line, message: () => bad.map((f) => f()).join('; ') })
    const phones = [get('phone'), get('phone_2')].map((p) => p.replace(/[^\d+]/g, '')).filter(Boolean)
    // Excel drops the leading zero of numbers typed as numbers
    .map((p) => (p.length === 9 && /^[5-8]/.test(p) ? '0' + p : p))
    rows.push({
      line, city: get('city'), area: get('area') || 'Other', week_start: week_start!, week_end: week_end!,
      shift: shift!, name: get('name'), name_ar: get('name_ar'), aliases: get('aliases').split('|').map(clean).filter(Boolean), address: get('address'), phones, notes: get('notes'),
    })
  })
  return { rows, errors }
}

export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, '')
  const first = t.split('\n')[0]
  const sep = first.split(';').length > first.split(',').length ? ';' : ','
  const out: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === sep) { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); out.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); out.push(row) }
  return out
}
