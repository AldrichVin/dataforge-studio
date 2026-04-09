import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Loader2, Download } from 'lucide-react'
import { CSVUploader } from '@/components/CSVUploader'
import { DataTable } from '@/components/DataTable'
import { VegaChart } from '@/components/VegaChart'
import type { ParsedCSV } from '@/lib/csv'
import { inferColumnTypes, getDataSummary, parseCSVString } from '@/lib/csv'
import { callClaude, getApiKey } from '@/lib/api'
import { DEMO_CSV, DEMO_REPORT_SECTIONS } from '@/lib/demos'

interface ReportSection {
  type: 'narrative' | 'chart'
  content?: string
  spec?: object
}

const SYSTEM_PROMPT = `You are a senior data analyst creating an executive report. Given a dataset, produce a JSON array of report sections mixing narrative analysis and Vega-Lite chart specifications.

Output format (JSON array, no markdown fences):
[
  { "type": "narrative", "content": "## Title\\n\\nMarkdown analysis text..." },
  { "type": "chart", "spec": { <valid Vega-Lite v5 spec with inline data> } },
  ...
]

Rules:
- Start with an Executive Summary narrative section
- Alternate between narrative and chart sections (4-6 sections total)
- Narratives should use markdown with **bold** for key findings and bullet points
- Charts must include inline data in "values", use dark theme config:
  {"background":"transparent","view":{"stroke":null},"axis":{"labelColor":"#9a9590","titleColor":"#e8e4df","gridColor":"#2e333d","domainColor":"#2e333d"},"legend":{"labelColor":"#9a9590","titleColor":"#e8e4df"}}
- Use varied chart types (bar, line, scatter, area, pie/arc)
- Colors: #d4943a, #4a9ead, #7b8fe0, #5cb870, #c9503c, #9a7bbd
- Include actionable insights and recommendations
- Each chart needs a title field`

export function ReportGenPage() {
  const [csvData, setCsvData] = useState<ParsedCSV | null>(null)
  const [sections, setSections] = useState<ReportSection[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    const apiKey = getApiKey()
    const data = csvData

    if (!data) return

    if (!apiKey) {
      setSections(DEMO_REPORT_SECTIONS)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const types = inferColumnTypes(data.headers, data.rows)
      const summary = getDataSummary(data.headers, data.rows, types)
      const dataStr = JSON.stringify(data.rows.slice(0, 100))

      const response = await callClaude(
        SYSTEM_PROMPT,
        `Dataset:\n${summary}\n\nData (up to 100 rows):\n${dataStr}\n\nGenerate a comprehensive analytical report.`,
        apiKey
      )

      const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
      const parsed = JSON.parse(cleaned)
      setSections(parsed)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report generation failed')
    } finally {
      setLoading(false)
    }
  }

  const loadDemo = () => {
    const parsed = parseCSVString(DEMO_CSV)
    setCsvData(parsed)
    setSections(DEMO_REPORT_SECTIONS)
  }

  const exportHTML = () => {
    const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>DataForge Report</title>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/vega@5"></script>
<script src="https://cdn.jsdelivr.net/npm/vega-lite@5"></script>
<script src="https://cdn.jsdelivr.net/npm/vega-embed@6"></script>
<style>body{font-family:'DM Sans',system-ui;max-width:800px;margin:0 auto;padding:2rem;background:#171a1f;color:#e8e4df}
h1,h2,h3{font-family:'Space Grotesk',system-ui;letter-spacing:-0.02em}
h2{color:#e8e4df;font-size:1.25rem}h3{color:#e8e4df;font-size:1rem}p{line-height:1.7;color:#9a9590}
.chart{margin:1.5rem 0;border:1px solid #2e333d;border-radius:8px;padding:1rem}
strong{color:#e8e4df}li{color:#9a9590}</style></head><body>
<h1>Data Analysis Report</h1>
${sections
  .map((s, i) =>
    s.type === 'narrative'
      ? `<div>${simpleMarkdown(s.content || '')}</div>`
      : `<div class="chart" id="chart-${i}"></div>
<script>vegaEmbed('#chart-${i}',${JSON.stringify(s.spec)},{actions:false,theme:'dark'})</script>`
  )
  .join('\n')}
</body></html>`
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'dataforge-report.html'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1
          className="text-text-primary mb-1"
          style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em' }}
        >
          Report Generator
        </h1>
        <p className="text-sm text-text-secondary">
          Produces narrative analysis and charts from your data in a single report.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="space-y-4">
          <div className="surface p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="label">Data source</span>
              <button onClick={loadDemo} className="text-xs text-accent hover:text-accent-hover" style={{ fontFamily: 'var(--font-display)' }}>
                Load demo
              </button>
            </div>
            <CSVUploader onParsed={setCsvData} compact />
            {csvData && (
              <p className="text-xs text-text-muted">
                {csvData.rows.length} rows, {csvData.headers.length} columns
              </p>
            )}
          </div>

          <button
            onClick={handleGenerate}
            disabled={!csvData || loading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <><Loader2 size={14} className="animate-spin" /> Generating...</>
            ) : (
              <>Generate Report<ArrowRight size={14} /></>
            )}
          </button>

          {sections.length > 0 && (
            <button
              onClick={exportHTML}
              className="btn-secondary w-full flex items-center justify-center gap-2"
            >
              <Download size={14} /> Export HTML
            </button>
          )}

          {!getApiKey() && (
            <p className="text-[10px] text-text-muted text-center">
              No API key — showing demo output
            </p>
          )}
        </div>

        <div className="lg:col-span-3">
          {error && (
            <div className="surface p-4 text-error text-sm mb-4">{error}</div>
          )}

          {sections.length > 0 ? (
            <div className="surface p-6 space-y-6">
              {sections.map((section, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                >
                  {section.type === 'narrative' ? (
                    <div
                      className="max-w-none text-sm leading-relaxed [&_h2]:text-text-primary [&_h2]:text-lg [&_h2]:mb-2 [&_h3]:text-text-primary [&_h3]:text-base [&_h3]:mb-2 [&_p]:text-text-secondary [&_strong]:text-text-primary [&_li]:text-text-secondary [&_ul]:pl-4"
                      style={{ fontFamily: 'var(--font-sans)' }}
                      dangerouslySetInnerHTML={{ __html: simpleMarkdown(section.content || '') }}
                    />
                  ) : section.spec ? (
                    <VegaChart spec={section.spec} />
                  ) : null}
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="surface p-16 flex flex-col items-center justify-center text-center">
              <p
                className="text-lg text-text-muted mb-1"
                style={{ fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '-0.02em' }}
              >
                No report yet
              </p>
              <p className="text-xs text-text-muted">
                Upload data to generate a multi-section analytical report.
              </p>
            </div>
          )}

          {csvData && sections.length === 0 && !loading && (
            <div className="mt-4">
              <DataTable headers={csvData.headers} rows={csvData.rows} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function simpleMarkdown(md: string): string {
  return md
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hulo])(.+)$/gm, '<p>$1</p>')
    .replace(/<p><\/p>/g, '')
}
