import writeXlsxFile from 'write-excel-file/browser'

export async function downloadXlsx(fileName: string, header: string[], rows: string[][]) {
  const data = [
    header.map((h) => ({ value: h, type: String, fontWeight: 'bold' as const })),
    ...rows.map((r) => r.map((v) => ({ value: v, type: String }))),
  ]
  await writeXlsxFile(data, { columns: header.map((h) => ({ width: /address|variants/i.test(h) ? 60 : 22 })), stickyRowsCount: 1 }).toFile(fileName)
}
