import { t } from '../lib/i18n'
import { useState } from 'react'
import { FileUp } from 'lucide-react'
import { readSheet } from 'read-excel-file/browser'
import type { Dataset } from '../lib/types'
import { parseCsv, parseTable, type ParsedFile } from '../lib/importer'
import { planImport, type ImportPlan } from '../lib/plan'
import { downloadXlsx } from '../lib/export'
import { longDate } from '../lib/duty'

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
    if (!parsed.rows.length) return setError(parsed.errors[0]?.message() ?? t('no_rows'))
    setPreview({ parsed, plan: planImport(data, parsed.rows, name) })
  }
  const read = async (file?: File) => {
    if (!file) return
    setError(''); setPreview(undefined)
    try {
      if (/\.csv$/i.test(file.name)) prepare(parseCsv(await file.text()), file.name)
      else if (/\.xlsx$/i.test(file.name)) prepare(await readSheet(file), file.name)
      else setError(t('wrong_type'))
    } catch { setError(t('unreadable')) }
  }
  const confirm = async () => {
    setBusy(true)
    try { await apply(preview!.plan); done(preview!.parsed.rows[0].city); setPreview(undefined) }
    catch (e) { setError(t('nothing_saved', { error: (e as Error).message })) }
    setBusy(false)
  }
  const loadSample = import.meta.env.MODE === 'preview'
    ? async () => prepare((await import('../../sample/casablanca.json')).default, 'casablanca_garde_2026-12-07_2027-01-03.xlsx')
    : undefined

  const starts = preview?.parsed.rows.map((r) => r.week_start).sort() ?? []
  const ends = preview?.parsed.rows.map((r) => r.week_end).sort() ?? []
  const problems = preview ? [...preview.parsed.errors.map((e) => t('line_skipped', { line: e.line, why: e.message() })), ...preview.plan.warnings.map((w) => w())] : []

  return (
    <>
      <label className={drag ? 'drop over' : 'drop'}
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); read(e.dataTransfer.files[0]) }}>
        <FileUp size={26} />
        <strong>{t('drop_title')}</strong>
        <span>{t('drop_text')}</span>
        <input type="file" accept=".xlsx,.csv" onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <div className="actions under">
        {loadSample && !data.imports.length && <button className="primary" onClick={loadSample}>{t('load_sample')}</button>}
        <button onClick={() => downloadXlsx('duty-template.xlsx',
          ['city', 'area', 'week_start', 'week_end', 'shift', 'name', 'name_ar', 'aliases', 'address', 'phone', 'phone_2', 'notes'], [])}>{t('template')}</button>
      </div>
      {error && <p className="notice bad" role="alert">{error}</p>}

      {preview && (
        <section className="review">
          <h2>{t('check_file', { file: preview.plan.fileName })}</h2>
          <p>{preview.plan.city}, {t('to', { a: longDate(starts[0]), b: longDate(ends.at(-1)!) })}</p>
          <dl>
            <div><dt>{t('rows_read')}</dt><dd>{preview.parsed.rows.length}</dd></div>
            <div><dt>{t('new_pharmacies')}</dt><dd>{preview.plan.newPharmacies.length}</dd></div>
            <div><dt>{t('slots_added')}</dt><dd>{preview.plan.newShifts.length}</dd></div>
            <div><dt>{t('already_saved')}</dt><dd>{preview.plan.duplicateShifts}</dd></div>
          </dl>
          {!!problems.length && (
            <details open={problems.length < 8}><summary>{t('to_look', { n: problems.length })}</summary><ul>{problems.map((p, i) => <li key={i}>{p}</li>)}</ul></details>
          )}
          <div className="actions">
            <button className="primary" disabled={busy || !preview.plan.newShifts.length} onClick={confirm}>
              {busy ? t('importing') : preview.plan.newShifts.length ? t('import') : t('already_imported')}
            </button>
            <button onClick={() => setPreview(undefined)}>{t('cancel')}</button>
          </div>
        </section>
      )}

      {!!data.imports.length && (
        <>
          <h2 className="section">{t('files')}</h2>
          <div className="sheet">
            <table>
              <thead><tr><th>{t('th_file')}</th><th>{t('city')}</th><th>{t('th_slots')}</th><th>{t('th_imported')}</th><th><span className="sr">{t('undo')}</span></th></tr></thead>
              <tbody>
                {data.imports.map((i) => (
                  <tr key={i.id} className="still">
                    <td>{i.file_name}</td><td>{i.city}</td><td>{i.row_count}</td><td>{longDate(i.created_at.slice(0, 10))}</td>
                    <td className="mark">
                      {confirmUndo === i.id ? (
                        <>
                          <button className="danger" onClick={async () => { setConfirmUndo(''); try { await undo(i.id) } catch (e) { setError((e as Error).message) } }}>{t('remove_slots', { n: i.row_count })}</button>
                          <button onClick={() => setConfirmUndo('')}>{t('keep')}</button>
                        </>
                      ) : <button onClick={() => setConfirmUndo(i.id)}>{t('undo_import')}</button>}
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
