// Name and phone normalisation. Everything that compares pharmacies goes through here.

const ARABIC_MARKS = /[\u064B-\u065F\u0670\u0640]/g

export function normalizeName(input: string): string {
  return input
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(ARABIC_MARKS, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .toUpperCase()
    .replace(/[’'`]/g, ' ')
    .replace(/[^A-Z0-9\u0621-\u064A]+/g, ' ')
    .replace(/(^| )(PHARMACIE|PHARMACY|PHARMA|PHCIE|PHIE|صيدليه)(?= |$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const STOP = new Set(['DE', 'DU', 'DES', 'D', 'LA', 'LE', 'LES', 'L', 'EL', 'AL', 'ET'])
export function coreTokens(name: string): string[] {
  const all = normalizeName(name).split(' ').filter(Boolean)
  const core = all.filter((t) => !STOP.has(t))
  return core.length ? core : all
}

/** Collapses the usual French/English spellings of the same Moroccan word. */
export function skeleton(name: string): string {
  return coreTokens(name).join('')
    .replace(/OU|W/g, 'U').replace(/CH|SH/g, 'S').replace(/KH/g, 'X').replace(/GH/g, 'G')
    .replace(/PH/g, 'F').replace(/Q|CK|C(?![EIY])/g, 'K').replace(/Y/g, 'I')
    .replace(/(.)\1+/g, '$1')
    .replace(/E$/, '')
}

function bigrams(s: string): Map<string, number> {
  const m = new Map<string, number>()
  for (let i = 0; i < s.length - 1; i++) {
    const g = s.slice(i, i + 2)
    m.set(g, (m.get(g) ?? 0) + 1)
  }
  return m
}
function dice(a: string, b: string): number {
  if (a === b) return a ? 1 : 0
  if (a.length < 2 || b.length < 2) return 0
  const A = bigrams(a), B = bigrams(b)
  let hit = 0
  for (const [g, n] of A) hit += Math.min(n, B.get(g) ?? 0)
  return (2 * hit) / (a.length + b.length - 2)
}

/** 0..1, tolerant to spelling, articles and word order. */
export function similarity(a: string, b: string): number {
  const sa = skeleton(a), sb = skeleton(b)
  if (!sa || !sb) return 0
  if (sa === sb) return 1
  const sort = (n: string) => coreTokens(n).map(skeleton).sort().join('')
  return Math.max(dice(sa, sb), dice(sort(a), sort(b))) * 0.98
}

/** Comparable form of a phone number: the last 9 digits (or all of them if shorter). */
export function phoneKey(input: string): string {
  let d = input.replace(/\D/g, '')
  if (d.startsWith('00212')) d = d.slice(5)
  else if (d.startsWith('212') && d.length >= 12) d = d.slice(3)
  return d.length >= 9 ? d.slice(-9) : d
}
export function samePhone(a: string, b: string): boolean {
  const x = phoneKey(a), y = phoneKey(b)
  if (x.length < 6 || y.length < 6) return false
  if (x.length === 9 && y.length === 9) return x === y
  return x.slice(-6) === y.slice(-6) // one side only has the short local number
}
export function formatPhone(input: string): string {
  const d = input.replace(/\D/g, '')
  return d.length === 10 ? d.replace(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5') : input
}

const GENERIC = new Set(['HAY', 'AIN', 'DERB', 'SIDI', 'PROJET', 'CENTRE', 'QUARTIER', 'RESIDENCE', 'COMMERCIAL', 'CENTRALE', 'MOHAMMADI', 'HOPITAL'])

/** Spellings to try against the database, most likely first. */
export function nameVariants(name: string, aliases: string[] = [], limit = 14): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const add = (v: string) => {
    const s = v.replace(/\s+/g, ' ').trim()
    if (s.replace(/\s/g, '').length < 3 || seen.has(s)) return
    seen.add(s); out.push(s)
  }
  const raw = name.toUpperCase().replace(/^\s*(PHARMACIE|PHARMACY)\s+/, '')
  const paren = raw.match(/^(.*?)\((.*?)\)?\s*$/)
  const bases = paren ? [paren[1], paren[2]] : [raw]
  aliases.forEach((a) => add(normalizeName(a)))
  for (const base of bases) {
    const full = normalizeName(base)
    const core = coreTokens(base).join(' ')
    add(full)
    add(core)
    add(full.replace(/ /g, ''))
    const swaps: [RegExp, string][] = [
      [/\bEL\b/g, 'AL'], [/\bAL\b/g, 'EL'], [/OU/g, 'W'], [/W/g, 'OU'], [/CH/g, 'SH'],
      [/Q/g, 'K'], [/K(?!H)/g, 'Q'], [/Y/g, 'I'], [/([B-DF-HJ-NP-TV-Z])\1/g, '$1'],
    ]
    for (const [re, to] of swaps) add(full.replace(re, to))
    const words = core.split(' ')
    // a single distinctive word is a last resort; place words alone would match half the city
    if (words.length > 1)
      words.filter((w) => w.length >= 4 && !GENERIC.has(w)).sort((a, b) => b.length - a.length).slice(0, 2).forEach(add)
  }
  return out.slice(0, limit)
}
