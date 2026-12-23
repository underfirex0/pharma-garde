// One interface, two homes for the data: this browser (no setup) or Supabase (shared, real).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Dataset, Pharmacy } from './types'
import type { ImportPlan } from './plan'

export interface Store {
  kind: 'browser' | 'supabase'
  load(): Promise<Dataset>
  applyImport(plan: ImportPlan): Promise<void>
  deleteImport(id: string): Promise<void>
  savePharmacy(p: Pharmacy): Promise<void>
}

const url = import.meta.env?.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null

const importRecord = (plan: ImportPlan) => ({
  id: plan.importId, file_name: plan.fileName, city: plan.city,
  row_count: plan.newShifts.length, created_at: new Date().toISOString(),
})

export function mergeImport(d: Dataset, plan: ImportPlan): Dataset {
  const upd = new Map(plan.updatedPharmacies.map((p) => [p.id, p]))
  return {
    imports: [importRecord(plan), ...d.imports],
    pharmacies: [...d.pharmacies.map((p) => upd.get(p.id) ?? p), ...plan.newPharmacies],
    shifts: [...d.shifts, ...plan.newShifts],
  }
}
/** Undo: removes the file's duty weeks, plus pharmacies it created that nothing else uses. */
export function removeImport(d: Dataset, id: string): Dataset {
  const shifts = d.shifts.filter((s) => s.import_id !== id)
  const used = new Set(shifts.map((s) => s.pharmacy_id))
  return {
    imports: d.imports.filter((i) => i.id !== id),
    shifts,
    pharmacies: d.pharmacies.filter((p) => used.has(p.id) || p.import_id !== id || p.match_status === 'matched'),
  }
}

const KEY = 'pharma-garde-v1'
const empty: Dataset = { pharmacies: [], shifts: [], imports: [] }
let memory: Dataset = empty
const read = (): Dataset => {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch { /* storage blocked */ }
  return memory
}
const write = (d: Dataset) => {
  memory = d
  try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* kept in memory only */ }
}
const browserStore: Store = {
  kind: 'browser',
  load: async () => read(),
  applyImport: async (plan) => write(mergeImport(read(), plan)),
  deleteImport: async (id) => write(removeImport(read(), id)),
  savePharmacy: async (p) => {
    const d = read()
    write({ ...d, pharmacies: d.pharmacies.map((x) => (x.id === p.id ? p : x)) })
  },
}

async function all<T>(sb: SupabaseClient, table: string): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) { // Supabase returns at most 1000 rows per request
    const { data, error } = await sb.from(table).select('*').order('id').range(from, from + 999)
    if (error) throw new Error(error.message)
    out.push(...(data as T[]))
    if (data.length < 1000) return out
  }
}
const check = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

const supabaseStore = (sb: SupabaseClient): Store => ({
  kind: 'supabase',
  load: async () => {
    const [pharmacies, shifts, imports] = await Promise.all([
      all<Dataset['pharmacies'][number]>(sb, 'pharmacies'),
      all<Dataset['shifts'][number]>(sb, 'shifts'),
      all<Dataset['imports'][number]>(sb, 'duty_imports'),
    ])
    imports.sort((a, b) => b.created_at.localeCompare(a.created_at))
    return { pharmacies, shifts, imports }
  },
  applyImport: async (plan) =>
    check(await sb.rpc('apply_import', {
      import_row: importRecord(plan),
      pharmacy_rows: [...plan.newPharmacies, ...plan.updatedPharmacies],
      shift_rows: plan.newShifts,
    })),
  deleteImport: async (id) => check(await sb.rpc('delete_import', { target: id })),
  savePharmacy: async (p) => check(await sb.from('pharmacies').update(p).eq('id', p.id)),
})

export const store: Store = supabase ? supabaseStore(supabase) : browserStore
