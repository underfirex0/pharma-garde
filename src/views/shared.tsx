import { t } from '../lib/i18n'
import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import type { MatchStatus, Shift } from '../lib/types'
import { formatPhone } from '../lib/text'

export function Phone({ value }: { value: string }) {
  const [done, setDone] = useState(false)
  return (
    <button className="phone" title={t('copy_number')} onClick={(e) => {
      e.stopPropagation()
      navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1200) }, () => {})
    }}>
      <span>{formatPhone(value)}</span>{done ? <Check size={13} /> : <Copy size={13} />}
    </button>
  )
}
export const ShiftTag = ({ shift }: { shift: Shift }) => (
  <span className={`tag s-${shift}`}>{t(`shift_${shift}`)}</span>
)
export const STATUSES: MatchStatus[] = ['unchecked', 'matched', 'review', 'not_found']
export const statusLabel = (s: MatchStatus) => t(`status_${s}`)
export const StatusTag = ({ status }: { status: MatchStatus }) => <span className={`status m-${status}`}>{statusLabel(status)}</span>

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="empty"><h2>{title}</h2>{children}</div>
}
