import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Loader2 } from 'lucide-react'
import { CSVUploader } from '@/components/CSVUploader'
import { DataTable } from '@/components/DataTable'
import { VegaChart } from '@/components/VegaChart'
import { SpecEditor } from '@/components/SpecEditor'
import type { ParsedCSV } from '@/lib/csv'
import { inferColumnTypes, getDataSummary, parseCSVString } from '@/lib/csv'
import { callClaude, getApiKey } from '@/lib/api'
import { DEMO_CSV, DEMO_NL_QUERIES, DEMO_VEGA_SPEC } from '@/lib/demos'

const SYSTEM_PROMPT = `You are a data visualization expert. Given a dataset description and a natural language request, generate a valid Vega-Lite v5 JSON specification.

Rules:
- Output ONLY the JSON spec, no markdown fences, no explanation
- Use the exact column names from the dataset
- Include inline data using the "values" key with the actual data rows
- Use appropriate mark types (bar, line, point, area, arc, etc.)
- Add tooltips for interactivity
- Use this config for dark theme:
  {"background":"transparent","view":{"stroke":null},"axis":{"labelColor":"#9a9590","titleColor":"#e8e4df","gridColor":"#2e333d","domainColor":"#2e333d"},"legend":{"labelColor":"#9a9590","titleColor":"#e8e4df"}}
- Use colors from this palette: #d4943a, #4a9ead, #7b8fe0, #5cb870, #c9503c, #9a7bbd
- Keep visualizations clean and readable`

export function NL2VISPage() {
  const [csvData, setCsvData] = useState<ParsedCSV | null>(null)
  const [query, setQuery] = useState('')
  const [spec, setSpec] = useState<object | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    const apiKey = getApiKey()
    const data = csvData

    if (!data) return

    if (!apiKey) {
      setSpec(DEMO_VEGA_SPEC)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const types = inferColumnTypes(data.headers, data.rows)
      const summary = getDataSummary(data.headers, data.rows, types)
      const dataPreview = JSON.stringify(data.rows.slice(0, 50))

      const userMessage = `Dataset:\n${summary}\n\nData (first 50 rows):\n${dataPreview}\n\nRequest: ${query}`

      const response = await callClaude(SYSTEM_PROMPT, userMessage, apiKey)
      const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
      const parsed = JSON.parse(cleaned)
      setSpec(parsed)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  const loadDemo = () => {
    const parsed = parseCSVString(DEMO_CSV)
    setCsvData(parsed)
    setQuery(DEMO_NL_QUERIES[0])
    setSpec(DEMO_VEGA_SPEC)
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1
          className="text-text-primary mb-1"
          style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em' }}
        >
          Natural Language to Chart
        </h1>
        <p className="text-sm text-text-secondary">
          Describe what you want to see. The system produces a Vega-Lite specification.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="surface p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="label">Data source</span>
              <button onClick={loadDemo} className="text-xs text-accent hover:text-accent-hover" style={{ fontFamily: 'var(--font-display)' }}>
                Load demo
              </button>
            </div>
            <CSVUploader onParsed={setCsvData} compact />
            {csvData && <DataTable headers={csvData.headers} rows={csvData.rows} maxRows={5} />}
          </div>

          <div className="surface p-4 space-y-3">
            <span className="label">Query</span>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Bar chart of sales by region"
              className="input-field h-20 resize-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {DEMO_NL_QUERIES.map((q) => (
                <button
                  key={q}
                  onClick={() => setQuery(q)}
                  className="px-2 py-1 text-[10px] rounded border border-border text-text-muted hover:text-text-primary hover:border-border-hover transition-colors"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {q}
                </button>
              ))}
            </div>
            <button
              onClick={handleGenerate}
              disabled={!csvData || !query.trim() || loading}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <><Loader2 size={14} className="animate-spin" /> Generating...</>
              ) : (
                <>Generate<ArrowRight size={14} /></>
              )}
            </button>
            {!getApiKey() && (
              <p className="text-[10px] text-text-muted text-center">
                No API key — showing demo output
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          {error && (
            <div className="surface p-4 text-error text-sm">{error}</div>
          )}

          {spec && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="surface p-5">
                <VegaChart spec={spec} />
              </div>
              <SpecEditor spec={spec} onChange={setSpec} />
            </motion.div>
          )}

          {!spec && !error && (
            <div className="surface p-16 flex flex-col items-center justify-center text-center">
              <p
                className="text-lg text-text-muted mb-1"
                style={{ fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '-0.02em' }}
              >
                No chart yet
              </p>
              <p className="text-xs text-text-muted">
                Upload data and write a query, or load the demo.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
