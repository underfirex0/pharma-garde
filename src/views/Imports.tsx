import { useState } from 'react'
import { FileUp } from 'lucide-react'
import { readSheet } from 'read-excel-file/browser'
import type { Dataset } from '../lib/types'
import { parseCsv, parseTable, type ParsedFile } from '../lib/importer'
import { planImport, type ImportPlan } from '../lib/plan'
import { downloadXlsx } from '../lib/export'
import { longDate, weekLabel } from '../lib/duty'

interface Preview { plan: ImportPlan; parsed: ParsedFile }

export default function Imports({ data, apply, undo, done }: {
  data: Dataset; apply: (p: ImportPlan) => Promise<void>; undo: (id: string) => Promise<void>; done: (city: string) => void
}) {
  const [preview, setPreview] = useState<Preview>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [confirmUndo, setConfirmUndo] = useState('')

  const prepare = (table: unknown[][], name: string) => {
    const parsed = parseTable(table)
    if (!parsed.rows.length) return setError(parsed.errors[0]?.message ?? 'The file has no rows.')
    setPreview({ parsed, plan: planImport(data, parsed.rows, name) })
  }
  const read = async (file?: File) => {
    if (!file) return
    setError(''); setPreview(undefined)
    try {
      if (/\.csv$/i.test(file.name)) prepare(parseCsv(await file.text()), file.name)
      else if (/\.xlsx$/i.test(file.name)) prepare(await readSheet(file), file.name)
      else setError('Use an .xlsx or .csv file.')
    } catch { setError('This file could not be read. Open it in Excel, save it again as .xlsx and retry.') }
  }
  const confirm = async () => {
    setBusy(true)
    try { await apply(preview!.plan); done(preview!.parsed.rows[0].city); setPreview(undefined) }
    catch (e) { setError(`Nothing was saved. ${(e as Error).message}`) }
    setBusy(false)
  }
  const loadSample = import.meta.env.MODE === 'preview'
    ? async () => prepare((await import('../../sample/casablanca.json')).default, 'casablanca_garde_2026-12-07_2027-01-03.xlsx')
    : undefined

  const weeks = preview ? [...new Set(preview.parsed.rows.map((r) => `${r.week_start}|${r.week_end}`))].sort() : []
  const problems = preview ? [...preview.parsed.errors.map((e) => `Line ${e.line} skipped: ${e.message}`), ...preview.plan.warnings] : []

  return (
    <>
      <label className={drag ? 'drop over' : 'drop'}
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); read(e.dataTransfer.files[0]) }}>
        <FileUp size={26} />
        <strong>Drop a duty file here, or choose one</strong>
        <span>Excel or CSV. You check it before anything is saved.</span>
        <input type="file" accept=".xlsx,.csv" onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <div className="actions under">
        {loadSample && !data.imports.length && <button className="primary" onClick={loadSample}>Load the Casablanca file</button>}
        <button onClick={() => downloadXlsx('duty-template.xlsx',
          ['city', 'area', 'week_start', 'week_end', 'shift', 'name', 'name_ar', 'address', 'phone', 'phone_2', 'notes'], [])}>Download empty template</button>
      </div>
      {error && <p className="notice bad" role="alert">{error}</p>}

      {preview && (
        <section className="review">
          <h2>Check {preview.plan.fileName}</h2>
          <p>{preview.plan.city}, {weeks.map((w) => weekLabel(...(w.split('|') as [string, string]))).join(', ')}</p>
          <dl>
            <div><dt>Rows read</dt><dd>{preview.parsed.rows.length}</dd></div>
            <div><dt>New pharmacies</dt><dd>{preview.plan.newPharmacies.length}</dd></div>
            <div><dt>Duty slots added</dt><dd>{preview.plan.newShifts.length}</dd></div>
            <div><dt>Already saved</dt><dd>{preview.plan.duplicateShifts}</dd></div>
          </dl>
          {!!problems.length && (
            <details open={problems.length < 8}><summary>{problems.length} to look at</summary><ul>{problems.map((p, i) => <li key={i}>{p}</li>)}</ul></details>
          )}
          <div className="actions">
            <button className="primary" disabled={busy || !preview.plan.newShifts.length} onClick={confirm}>
              {busy ? 'Importing…' : preview.plan.newShifts.length ? 'Import' : 'Already imported'}
            </button>
            <button onClick={() => setPreview(undefined)}>Cancel</button>
          </div>
        </section>
      )}

      {!!data.imports.length && (
        <>
          <h2 className="section">Imported files</h2>
          <div className="sheet">
            <table>
              <thead><tr><th>File</th><th>City</th><th>Duty slots</th><th>Imported</th><th><span className="sr">Undo</span></th></tr></thead>
              <tbody>
                {data.imports.map((i) => (
                  <tr key={i.id} className="still">
                    <td>{i.file_name}</td><td>{i.city}</td><td>{i.row_count}</td><td>{longDate(i.created_at.slice(0, 10))}</td>
                    <td className="mark">
                      {confirmUndo === i.id ? (
                        <>
                          <button className="danger" onClick={async () => { setConfirmUndo(''); try { await undo(i.id) } catch (e) { setError((e as Error).message) } }}>Remove its {i.row_count} slots</button>
                          <button onClick={() => setConfirmUndo('')}>Keep</button>
                        </>
                      ) : <button onClick={() => setConfirmUndo(i.id)}>Undo import</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}
