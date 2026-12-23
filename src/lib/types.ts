export type Shift = 'DAY' | 'EXTENDED' | 'FULL' | 'NIGHT'
export type MatchStatus = 'unchecked' | 'matched' | 'review' | 'not_found'

export interface Pharmacy {
  id: string
  city: string
  area: string
  name: string
  name_ar: string
  address: string
  phones: string[]
  aliases: string[]
  notes: string
  match_status: MatchStatus
  external_id: string
  external_name: string
  import_id: string | null
}
export interface DutyShift {
  id: string
  pharmacy_id: string
  import_id: string
  week_start: string // yyyy-mm-dd
  week_end: string
  shift: Shift
}
export interface DutyImport {
  id: string
  file_name: string
  city: string
  row_count: number
  created_at: string
}
export interface Dataset {
  pharmacies: Pharmacy[]
  shifts: DutyShift[]
  imports: DutyImport[]
}

export const SHIFTS: { id: Shift; label: string; hours: string; spans: [number, number][] }[] = [
  { id: 'DAY', label: 'Day', hours: '09:00 – 21:00', spans: [[9, 21]] },
  { id: 'EXTENDED', label: 'Until midnight', hours: '09:00 – 00:00', spans: [[9, 24]] },
  { id: 'FULL', label: '24 hours', hours: 'All day and night', spans: [[0, 24]] },
  { id: 'NIGHT', label: 'Night', hours: '21:00 – 09:00', spans: [[0, 9], [21, 24]] },
]
export const shiftInfo = (id: Shift) => SHIFTS.find((s) => s.id === id)!
