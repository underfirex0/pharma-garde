import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { shiftInfo, type MatchStatus, type Shift } from '../lib/types'
import { formatPhone } from '../lib/text'

export function Phone({ value }: { value: string }) {
  const [done, setDone] = useState(false)
  return (
    <button className="phone" title="Copy number" onClick={(e) => {
      e.stopPropagation()
      navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1200) }, () => {})
    }}>
      <span>{formatPhone(value)}</span>{done ? <Check size={13} /> : <Copy size={13} />}
    </button>
  )
}
export const ShiftTag = ({ shift }: { shift: Shift }) => (
  <span className={`tag s-${shift}`}>{shiftInfo(shift).label}</span>
)
export const STATUS: Record<MatchStatus, string> = {
  unchecked: 'Not checked', matched: 'Matched', review: 'To review', not_found: 'Not found',
}
export const StatusTag = ({ status }: { status: MatchStatus }) => <span className={`status m-${status}`}>{STATUS[status]}</span>

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="empty"><h2>{title}</h2>{children}</div>
}
