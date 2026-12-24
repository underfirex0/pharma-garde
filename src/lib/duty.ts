import { locale } from './i18n'
import type { DutyShift, Shift } from './types'

export function moroccoNow(at = new Date()): { date: string; hour: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(at).map((x) => [x.type, x.value]),
  )
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) + Number(p.minute) / 60 }
}

export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function isOpenNow(s: Pick<DutyShift, 'week_start' | 'week_end' | 'shift'>, now = moroccoNow()): boolean {
  const inWeek = (d: string) => d >= s.week_start && d <= s.week_end
  const { hour, date } = now
  const map: Record<Shift, () => boolean> = {
    FULL: () => inWeek(date),
    DAY: () => inWeek(date) && hour >= 9 && hour < 21,
    EXTENDED: () => inWeek(date) && hour >= 9,
    // a night that started yesterday evening still belongs to yesterday's week
    NIGHT: () => (hour >= 21 && inWeek(date)) || (hour < 9 && inWeek(addDays(date, -1))),
  }
  return map[s.shift]()
}

const fmt = (d: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale(), { ...o, timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'))
/** The Monday-to-Sunday week a date belongs to. Used to group daily and weekend rosters. */
export function calendarWeek(date: string): [string, string] {
  const monday = addDays(date, -((new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7))
  return [monday, addDays(monday, 6)]
}
type Span = { week_start: string; week_end: string }
/** A duty shorter than a full week (one day, a week-end). */
export const isPartWeek = (s: Span) => s.week_end < addDays(s.week_start, 6)
export function periodOf(s: Span): string {
  const week = calendarWeek(s.week_start)
  return (isPartWeek(s) && s.week_end <= week[1] ? week : [s.week_start, s.week_end]).join('|')
}
/** The single days a part-week duty covers. */
export function daysOf(s: Span): string[] {
  const days: string[] = []
  if (isPartWeek(s)) for (let d = s.week_start; d <= s.week_end; d = addDays(d, 1)) days.push(d)
  return days
}
export const dayLabel = (d: string) => fmt(d, { weekday: 'short', day: 'numeric' })
export const fullDay = (d: string) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })

export const shortDate = (d: string) => fmt(d, { day: 'numeric', month: 'short' })
export const longDate = (d: string) => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' })
export const weekLabel = (start: string, end: string) =>
  start.slice(0, 7) === end.slice(0, 7) ? `${Number(start.slice(8))} – ${shortDate(end)}` : `${shortDate(start)} – ${shortDate(end)}`
