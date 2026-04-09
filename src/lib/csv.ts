import Papa from 'papaparse'

export interface ParsedCSV {
  headers: string[]
  rows: Record<string, string>[]
  preview: string
}

export function parseCSV(file: File): Promise<ParsedCSV> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields || []
        const rows = results.data as Record<string, string>[]
        const previewRows = rows.slice(0, 5)
        const preview = formatPreview(headers, previewRows)
        resolve({ headers, rows, preview })
      },
      error: (error) => reject(error),
    })
  })
}

export function parseCSVString(csvString: string): ParsedCSV {
  const results = Papa.parse(csvString, {
    header: true,
    skipEmptyLines: true,
  })
  const headers = results.meta.fields || []
  const rows = results.data as Record<string, string>[]
  const preview = formatPreview(headers, rows.slice(0, 5))
  return { headers, rows, preview }
}

function formatPreview(
  headers: string[],
  rows: Record<string, string>[]
): string {
  const lines = [headers.join(', ')]
  for (const row of rows) {
    lines.push(headers.map((h) => row[h] ?? '').join(', '))
  }
  return lines.join('\n')
}

export function inferColumnTypes(
  headers: string[],
  rows: Record<string, string>[]
): Record<string, 'quantitative' | 'nominal' | 'temporal' | 'ordinal'> {
  const types: Record<string, 'quantitative' | 'nominal' | 'temporal' | 'ordinal'> = {}
  const sampleSize = Math.min(rows.length, 20)

  for (const header of headers) {
    const values = rows.slice(0, sampleSize).map((r) => r[header]).filter(Boolean)
    const numericCount = values.filter((v) => !isNaN(Number(v))).length
    const dateCount = values.filter((v) => !isNaN(Date.parse(v))).length

    if (numericCount > sampleSize * 0.7) {
      types[header] = 'quantitative'
    } else if (dateCount > sampleSize * 0.7 && numericCount < sampleSize * 0.3) {
      types[header] = 'temporal'
    } else {
      types[header] = 'nominal'
    }
  }

  return types
}

export function getDataSummary(
  headers: string[],
  rows: Record<string, string>[],
  types: Record<string, string>
): string {
  const lines = [`Dataset: ${rows.length} rows, ${headers.length} columns\n`]
  lines.push('Columns:')
  for (const h of headers) {
    const uniqueValues = new Set(rows.map((r) => r[h])).size
    const sample = rows
      .slice(0, 3)
      .map((r) => r[h])
      .join(', ')
    lines.push(`  - ${h} (${types[h]}, ${uniqueValues} unique) e.g.: ${sample}`)
  }
  return lines.join('\n')
}
