import { useState, useCallback, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Play, Plus, Trash2, Loader2 } from 'lucide-react'
import { CSVUploader } from '@/components/CSVUploader'
import { VegaChart } from '@/components/VegaChart'
import type { ParsedCSV } from '@/lib/csv'
import { parseCSVString } from '@/lib/csv'
import { DEMO_CSV } from '@/lib/demos'
import initSqlJs, { type Database as SqlDatabase } from 'sql.js'

interface QueryPanel {
  id: string
  sql: string
  results: { columns: string[]; values: (string | number | null)[][] } | null
  error: string | null
  chartType: 'bar' | 'line' | 'point' | 'area' | 'arc'
}

const SQL_WASM_URL = 'https://sql.js.org/dist/sql-wasm.wasm'

export function DashboardPage() {
  const [csvData, setCsvData] = useState<ParsedCSV | null>(null)
  const [db, setDb] = useState<SqlDatabase | null>(null)
  const [loading, setLoading] = useState(false)
  const [panels, setPanels] = useState<QueryPanel[]>([])
  const [tableName, setTableName] = useState('data')
  const dbRef = useRef<SqlDatabase | null>(null)

  const initDb = useCallback(async (data: ParsedCSV) => {
    setLoading(true)
    try {
      const SQL = await initSqlJs({ locateFile: () => SQL_WASM_URL })
      const database = new SQL.Database()

      const colDefs = data.headers
        .map((h) => {
          const safeName = h.replace(/[^a-zA-Z0-9_]/g, '_')
          const isNumeric = data.rows.slice(0, 10).every((r) => !isNaN(Number(r[h])) && r[h] !== '')
          return `"${safeName}" ${isNumeric ? 'REAL' : 'TEXT'}`
        })
        .join(', ')

      database.run(`CREATE TABLE ${tableName} (${colDefs})`)

      const safeHeaders = data.headers.map((h) => h.replace(/[^a-zA-Z0-9_]/g, '_'))
      const placeholders = safeHeaders.map(() => '?').join(', ')
      const stmt = database.prepare(`INSERT INTO ${tableName} VALUES (${placeholders})`)

      for (const row of data.rows) {
        const values = data.headers.map((h) => {
          const val = row[h]
          const isNumeric = !isNaN(Number(val)) && val !== ''
          return isNumeric ? Number(val) : val
        })
        stmt.run(values)
      }
      stmt.free()

      if (dbRef.current) dbRef.current.close()
      dbRef.current = database
      setDb(database)
    } catch (err) {
      // DB init failed silently
    } finally {
      setLoading(false)
    }
  }, [tableName])

  useEffect(() => {
    return () => {
      if (dbRef.current) dbRef.current.close()
    }
  }, [])

  const handleCsvParsed = (data: ParsedCSV) => {
    setCsvData(data)
    setPanels([])
    initDb(data)
  }

  const addPanel = () => {
    setPanels([
      ...panels,
      {
        id: crypto.randomUUID(),
        sql: `SELECT * FROM ${tableName} LIMIT 10`,
        results: null,
        error: null,
        chartType: 'bar',
      },
    ])
  }

  const runQuery = (id: string) => {
    if (!db) return
    setPanels(
      panels.map((p) => {
        if (p.id !== id) return p
        try {
          const [result] = db.exec(p.sql)
          if (!result) return { ...p, results: { columns: [], values: [] }, error: null }
          return { ...p, results: result, error: null }
        } catch (err) {
          return { ...p, results: null, error: err instanceof Error ? err.message : 'Query failed' }
        }
      })
    )
  }

  const updatePanel = (id: string, updates: Partial<QueryPanel>) => {
    setPanels(panels.map((p) => (p.id === id ? { ...p, ...updates } : p)))
  }

  const removePanel = (id: string) => {
    setPanels(panels.filter((p) => p.id !== id))
  }

  const buildSpec = (panel: QueryPanel) => {
    if (!panel.results || panel.results.columns.length < 1) return null
    const { columns, values } = panel.results

    const data = values.map((row) => {
      const obj: Record<string, string | number | null> = {}
      columns.forEach((col, i) => { obj[col] = row[i] })
      return obj
    })

    const xField = columns[0]
    const yField = columns.length > 1 ? columns[1] : columns[0]
    const isNumericY = data.length > 0 && typeof data[0][yField] === 'number'

    if (panel.chartType === 'arc') {
      return {
        $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
        data: { values: data },
        mark: { type: 'arc', innerRadius: 50 },
        encoding: {
          theta: { field: yField, type: 'quantitative' },
          color: {
            field: xField,
            type: 'nominal',
            scale: { range: ['#d4943a', '#4a9ead', '#7b8fe0', '#5cb870', '#c9503c', '#9a7bbd'] },
          },
          tooltip: columns.map((c) => ({ field: c })),
        },
        config: darkConfig,
      }
    }

    return {
      $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
      data: { values: data },
      mark: {
        type: panel.chartType,
        ...(panel.chartType === 'bar' ? { cornerRadiusTopLeft: 4, cornerRadiusTopRight: 4, color: '#d4943a' } : {}),
        ...(panel.chartType === 'line' ? { point: true, color: '#d4943a' } : {}),
        ...(panel.chartType === 'point' ? { color: '#d4943a', filled: true } : {}),
        ...(panel.chartType === 'area' ? { color: '#d4943a', opacity: 0.6, line: true } : {}),
      },
      encoding: {
        x: { field: xField, type: isNumericY ? 'nominal' : 'nominal', axis: { labelAngle: -45 } },
        y: { field: yField, type: isNumericY ? 'quantitative' : 'nominal' },
        tooltip: columns.map((c) => ({ field: c })),
      },
      config: darkConfig,
    }
  }

  const loadDemo = () => {
    const parsed = parseCSVString(DEMO_CSV)
    handleCsvParsed(parsed)
    setTimeout(() => {
      setPanels([
        {
          id: '1',
          sql: `SELECT Region, SUM(Sales) as Total_Sales FROM ${tableName} GROUP BY Region ORDER BY Total_Sales DESC`,
          results: null,
          error: null,
          chartType: 'bar',
        },
        {
          id: '2',
          sql: `SELECT Month, SUM(Sales) as Sales FROM ${tableName} GROUP BY Month`,
          results: null,
          error: null,
          chartType: 'line',
        },
      ])
    }, 500)
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1
          className="text-text-primary mb-1"
          style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em' }}
        >
          SQL Dashboard
        </h1>
        <p className="text-sm text-text-secondary">
          Load CSV into an in-browser SQLite database. Write SQL, get instant charts.
        </p>
      </div>

      <div className="surface p-4 mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1 w-full sm:w-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="label">Data source</span>
              <button onClick={loadDemo} className="text-xs text-accent hover:text-accent-hover" style={{ fontFamily: 'var(--font-display)' }}>
                Load demo
              </button>
            </div>
            <CSVUploader onParsed={handleCsvParsed} compact />
          </div>
          {csvData && (
            <div className="text-xs text-text-muted shrink-0">
              <p>Table: <code className="text-accent" style={{ fontFamily: 'var(--font-mono)' }}>{tableName}</code></p>
              <p>{csvData.rows.length} rows, {csvData.headers.length} cols</p>
              {loading && <p className="text-warning flex items-center gap-1"><Loader2 size={10} className="animate-spin" /> Loading...</p>}
              {db && !loading && <p className="text-success">Ready</p>}
            </div>
          )}
        </div>
      </div>

      {/* Panels */}
      {db && (
        <div className="space-y-4">
          {panels.map((panel) => (
            <motion.div
              key={panel.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="surface p-4"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="flex-1">
                  <textarea
                    value={panel.sql}
                    onChange={(e) => updatePanel(panel.id, { sql: e.target.value })}
                    className="input-field text-xs h-20 resize-none"
                    style={{ fontFamily: 'var(--font-mono)' }}
                    placeholder="SELECT * FROM data LIMIT 10"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault()
                        runQuery(panel.id)
                      }
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    onClick={() => runQuery(panel.id)}
                    className="btn-primary !px-3 !py-2 flex items-center gap-1"
                  >
                    <Play size={12} /> Run
                  </button>
                  <select
                    value={panel.chartType}
                    onChange={(e) => updatePanel(panel.id, { chartType: e.target.value as QueryPanel['chartType'] })}
                    className="input-field text-xs !py-1.5"
                  >
                    <option value="bar">Bar</option>
                    <option value="line">Line</option>
                    <option value="point">Scatter</option>
                    <option value="area">Area</option>
                    <option value="arc">Pie</option>
                  </select>
                  <button
                    onClick={() => removePanel(panel.id)}
                    className="p-1.5 rounded text-text-muted hover:text-error hover:bg-error/10 transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {panel.error && (
                <div className="p-2 rounded bg-error/10 border border-error/30 text-error text-xs mb-3">
                  {panel.error}
                </div>
              )}

              {panel.results && panel.results.columns.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-bg-tertiary">
                          {panel.results.columns.map((c) => (
                            <th key={c} className="px-3 py-1.5 text-left text-text-secondary font-medium whitespace-nowrap">
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {panel.results.values.slice(0, 20).map((row, i) => (
                          <tr key={i} className="border-t border-border">
                            {row.map((val, j) => (
                              <td key={j} className="px-3 py-1 text-text-primary whitespace-nowrap">
                                {val?.toString() ?? 'NULL'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {panel.results.values.length > 20 && (
                      <div className="px-3 py-1 text-[10px] text-text-muted bg-bg-tertiary border-t border-border">
                        Showing 20 of {panel.results.values.length} rows
                      </div>
                    )}
                  </div>
                  {(() => {
                    const spec = buildSpec(panel)
                    return spec ? <VegaChart spec={spec} height={250} /> : null
                  })()}
                </div>
              )}
            </motion.div>
          ))}

          <button
            onClick={addPanel}
            className="w-full py-3 rounded-lg border-2 border-dashed border-border hover:border-border-hover text-text-muted hover:text-text-secondary transition-colors flex items-center justify-center gap-2 text-xs"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Plus size={14} /> Add query panel
          </button>
        </div>
      )}

      {!db && !loading && (
        <div className="surface p-16 flex flex-col items-center justify-center text-center">
          <p
            className="text-lg text-text-muted mb-1"
            style={{ fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '-0.02em' }}
          >
            No database loaded
          </p>
          <p className="text-xs text-text-muted">
            Upload a CSV to load it into an in-browser SQLite database.
          </p>
        </div>
      )}
    </div>
  )
}

const darkConfig = {
  background: 'transparent',
  view: { stroke: null },
  axis: {
    labelColor: '#9a9590',
    titleColor: '#e8e4df',
    gridColor: '#2e333d',
    domainColor: '#2e333d',
  },
  legend: {
    labelColor: '#9a9590',
    titleColor: '#e8e4df',
  },
}
