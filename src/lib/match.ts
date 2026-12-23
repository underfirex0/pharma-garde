// Finds each pharmacy in your database: phone first, then one spelling after another.
import type { MatchStatus, Pharmacy } from './types'
import { nameVariants, samePhone, similarity } from './text'

export interface Candidate { id: string; name: string; phones: string[]; city?: string }
export interface Registry {
  byPhone(phone: string, city: string): Promise<Candidate[]>
  byName(name: string, city: string): Promise<Candidate[]>
}
export interface MatchResult { status: MatchStatus; best?: Candidate; score: number; tried: string[] }

export function score(p: Pharmacy, c: Candidate): number {
  const phone = p.phones.some((a) => c.phones.some((b) => samePhone(a, b)))
  const name = Math.max(...[p.name, p.name_ar, ...p.aliases].filter(Boolean).map((n) => similarity(n, c.name)))
  return phone ? 0.65 + 0.35 * name : 0.9 * name
}

export async function matchPharmacy(p: Pharmacy, registry: Registry): Promise<MatchResult> {
  const tried: string[] = []
  let best: Candidate | undefined, top = 0
  const consider = (list: Candidate[]) => {
    for (const c of list) { const s = score(p, c); if (s > top) { top = s; best = c } }
  }
  for (const phone of p.phones) {
    tried.push(phone)
    consider(await registry.byPhone(phone, p.city))
  }
  if (top < 0.85) {
    for (const v of nameVariants(p.name, p.name_ar ? [...p.aliases, p.name_ar] : p.aliases)) {
      tried.push(v)
      consider(await registry.byName(v, p.city))
      if (top >= 0.85) break
    }
  }
  const status: MatchStatus = top >= 0.85 ? 'matched' : top >= 0.55 ? 'review' : 'not_found'
  return { status, best: status === 'not_found' ? undefined : best, score: top, tried }
}
