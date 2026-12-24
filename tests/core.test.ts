import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { readSheet } from 'read-excel-file/node'
import { parseTable, parseCsv, toDate } from '../src/lib/importer'
import { planImport } from '../src/lib/plan'
import { mergeImport, removeImport } from '../src/lib/store'
import { nameVariants, samePhone, similarity } from '../src/lib/text'
import { daysOf, isOpenNow, periodOf } from '../src/lib/duty'
import { matchPharmacy, type Candidate } from '../src/lib/match'
import type { Dataset } from '../src/lib/types'

const empty: Dataset = { pharmacies: [], shifts: [], imports: [] }
const file = 'sample/casablanca_garde_2026-12-07_2027-01-03.xlsx'

describe('Casablanca file', () => {
  it('imports 156 rows, re-imports nothing, and can be undone', async () => {
    const parsed = parseTable(await readSheet(readFileSync(file)))
    expect(parsed.errors).toEqual([])
    expect(parsed.rows).toHaveLength(156)
    const plan = planImport(empty, parsed.rows, 'a.xlsx')
    expect(plan.newPharmacies).toHaveLength(156)
    expect(plan.newShifts).toHaveLength(156)
    const data = mergeImport(empty, plan)
    const again = planImport(data, parsed.rows, 'a.xlsx')
    expect([again.newPharmacies.length, again.newShifts.length, again.duplicateShifts]).toEqual([0, 0, 156])
    expect(removeImport(data, plan.importId)).toEqual(empty)
  })
})

describe('matching', () => {
  it('compares phones in every written form', () => {
    expect(samePhone('0522341339', '+212 5 22 34 13 39')).toBe(true)
    expect(samePhone('34.13.39', '0522341339')).toBe(true)
    expect(samePhone('0522341339', '0537341339')).toBe(false)
  })
  it('tolerates spelling differences but not different pharmacies', () => {
    expect(similarity('PHARMACIE AL MOUSTAKBAL', 'Pharmacie El Mostakbal')).toBeGreaterThan(0.7)
    expect(similarity('PHARMACIE ROUDANI', 'Roudany')).toBeGreaterThan(0.85)
    expect(similarity('PHARMACIE OUMNIA', 'PHARMACIE VIDAL')).toBeLessThan(0.3)
    expect(nameVariants('PHARMACIE AD-DAMANE(CHARAM CHEIKH)')).toContain('CHARAM CHEIKH')
  })
  it('finds by phone, then by another spelling, and admits when it cannot', async () => {
    const p = mergeImport(empty, planImport(empty, parseTable([
      ['city', 'week_start', 'week_end', 'shift', 'name', 'phone'],
      ['Casablanca', '2026-12-21', '2026-12-27', 'FULL', 'PHARMACIE OUED EL MAKHAZINE', '0522527017'],
    ]).rows, 'x')).pharmacies[0]
    const db: Candidate[] = [{ id: '7', name: 'Pharmacie Wed Makhazine', phones: ['0522 52 70 17'] }]
    const byPhone = await matchPharmacy(p, { byPhone: async () => db, byName: async () => [] })
    expect([byPhone.status, byPhone.best?.id]).toEqual(['matched', '7'])
    const none = await matchPharmacy(p, { byPhone: async () => [], byName: async () => [] })
    expect(none.status).toBe('not_found')
    expect(none.tried.length).toBeGreaterThan(3)
  })
})

describe('files and hours', () => {
  it('reads French dates and semicolon CSV', () => {
    expect(toDate('07/12/2026')).toBe('2026-12-07')
    expect(toDate('31/02/2026')).toBeNull()
    expect(parseCsv('a;b\n"x;y";2')).toEqual([['a', 'b'], ['x;y', '2']])
  })
  it('keeps last night’s pharmacy open after midnight', () => {
    const night = { week_start: '2026-12-14', week_end: '2026-12-20', shift: 'NIGHT' as const }
    expect(isOpenNow(night, { date: '2026-12-21', hour: 3 })).toBe(true)
    expect(isOpenNow(night, { date: '2026-12-14', hour: 3 })).toBe(false)
  })
})

describe('daily rosters', () => {
  it('puts a week-end in the same week as its weekdays, and leaves full weeks alone', () => {
    const weekend = { week_start: '2027-01-09', week_end: '2027-01-10' }
    expect(periodOf(weekend)).toBe('2027-01-04|2027-01-10')
    expect(daysOf(weekend)).toEqual(['2027-01-09', '2027-01-10'])
    expect(daysOf({ week_start: '2026-12-07', week_end: '2026-12-13' })).toEqual([])
  })
  it('groups single days into their calendar week', () => {
    expect(periodOf({ week_start: '2026-12-23', week_end: '2026-12-23' })).toBe('2026-12-21|2026-12-27')
    expect(periodOf({ week_start: '2026-12-27', week_end: '2026-12-27' })).toBe('2026-12-21|2026-12-27')
  })
  it('keeps other spellings from the file and stores each pharmacy once', async () => {
    const rows = parseTable([
      ['city', 'week_start', 'week_end', 'shift', 'name', 'aliases', 'phone'],
      ['Guercif', '2026-12-17', '2026-12-17', 'FULL', 'PHARMACIE ENNAKD', 'ANNAKD|NEKD', '0535200115'],
      ['Guercif', '2027-01-04', '2027-01-04', 'FULL', 'PHARMACIE ENNAKD', 'ANNAKD|NEKD', '0535200115'],
    ]).rows
    const plan = planImport(empty, rows, 'g')
    expect(plan.newPharmacies).toHaveLength(1)
    expect(plan.newShifts).toHaveLength(2)
    expect(plan.newPharmacies[0].aliases).toEqual(['ANNAKD', 'NEKD'])
  })
})
