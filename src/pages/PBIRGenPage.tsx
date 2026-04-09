import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Download, Code2, Plus, Trash2, Database, BarChart3 } from 'lucide-react'
import { CSVUploader } from '@/components/CSVUploader'
import { DataTable } from '@/components/DataTable'
import type { ParsedCSV } from '@/lib/csv'
import { inferColumnTypes, parseCSVString } from '@/lib/csv'
import { DEMO_CSV } from '@/lib/demos'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'

interface VisualConfig {
  id: string
  type: 'barChart' | 'lineChart' | 'table' | 'card' | 'pieChart'
  title: string
  xField: string
  yField: string
  aggregation: 'sum' | 'avg' | 'count' | 'min' | 'max'
}

const VISUAL_TYPES = [
  { value: 'barChart', label: 'Bar Chart' },
  { value: 'lineChart', label: 'Line Chart' },
  { value: 'table', label: 'Table' },
  { value: 'card', label: 'Card (KPI)' },
  { value: 'pieChart', label: 'Pie Chart' },
]

const AGGREGATIONS = ['sum', 'avg', 'count', 'min', 'max'] as const

// PBI internal visual type identifiers
const PBI_VISUAL_TYPES: Record<VisualConfig['type'], string> = {
  barChart: 'clusteredColumnChart',
  lineChart: 'lineChart',
  table: 'tableEx',
  card: 'card',
  pieChart: 'pieChart',
}

// PBI SQExpr aggregation function codes
const PBI_AGG_FUNCTIONS: Record<VisualConfig['aggregation'], number> = {
  sum: 0,
  avg: 1,
  min: 3,
  max: 4,
  count: 5,
}

// Data role names per PBI visual type
const DATA_ROLES: Record<string, { category: string; value: string }> = {
  clusteredColumnChart: { category: 'Category', value: 'Y' },
  lineChart: { category: 'Category', value: 'Y' },
  pieChart: { category: 'Category', value: 'Y' },
  card: { category: 'Fields', value: 'Fields' },
  tableEx: { category: 'Values', value: 'Values' },
}

function buildColumnRef(tableName: string, columnName: string) {
  return {
    Column: {
      Expression: { SourceRef: { Entity: tableName } },
      Property: columnName,
    },
  }
}

function buildAggRef(tableName: string, columnName: string, aggFn: number) {
  return {
    Aggregation: {
      Expression: buildColumnRef(tableName, columnName),
      Function: aggFn,
    },
  }
}

function buildVisualJson(v: VisualConfig, index: number): object {
  const pbiType = PBI_VISUAL_TYPES[v.type]
  const roles = DATA_ROLES[pbiType]
  const aggFn = PBI_AGG_FUNCTIONS[v.aggregation]

  const categoryProjection = {
    field: buildColumnRef('Data', v.xField),
    queryRef: `Data.${v.xField}`,
    active: true,
  }

  const valueProjection = {
    field: buildAggRef('Data', v.yField, aggFn),
    queryRef: `${v.aggregation}(Data.${v.yField})`,
    active: true,
  }

  let queryState: Record<string, { projections: object[] }>

  if (v.type === 'card') {
    queryState = { [roles.value]: { projections: [valueProjection] } }
  } else if (v.type === 'table') {
    queryState = { [roles.value]: { projections: [categoryProjection, valueProjection] } }
  } else {
    queryState = {
      [roles.category]: { projections: [categoryProjection] },
      [roles.value]: { projections: [valueProjection] },
    }
  }

  return {
    $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/1.0.0/schema.json',
    name: v.id.replace(/-/g, '').slice(0, 20),
    position: {
      x: (index % 2) * 640,
      y: Math.floor(index / 2) * 360,
      z: index,
      width: 620,
      height: 340,
      tabOrder: index,
    },
    visual: {
      visualType: pbiType,
      query: { queryState },
      objects: v.title
        ? {
            title: [
              {
                properties: {
                  text: { expr: { Literal: { Value: `'${v.title}'` } } },
                  show: { expr: { Literal: { Value: 'true' } } },
                },
              },
            ],
          }
        : undefined,
    },
  }
}

export function PBIRGenPage() {
  const [csvData, setCsvData] = useState<ParsedCSV | null>(null)
  const [visuals, setVisuals] = useState<VisualConfig[]>([])
  const [showJson, setShowJson] = useState(false)

  const columnTypes = useMemo(() => {
    if (!csvData) return {}
    return inferColumnTypes(csvData.headers, csvData.rows)
  }, [csvData])

  const addVisual = () => {
    if (!csvData) return
    const headers = csvData.headers
    setVisuals([
      ...visuals,
      {
        id: crypto.randomUUID(),
        type: 'barChart',
        title: `Visual ${visuals.length + 1}`,
        xField: headers[0] || '',
        yField: headers[1] || headers[0] || '',
        aggregation: 'sum',
      },
    ])
  }

  const updateVisual = (id: string, updates: Partial<VisualConfig>) => {
    setVisuals(visuals.map((v) => (v.id === id ? { ...v, ...updates } : v)))
  }

  const removeVisual = (id: string) => {
    setVisuals(visuals.filter((v) => v.id !== id))
  }

  const loadDemo = () => {
    const parsed = parseCSVString(DEMO_CSV)
    setCsvData(parsed)
    setVisuals([
      { id: crypto.randomUUID(), type: 'barChart', title: 'Sales by Region', xField: 'Region', yField: 'Sales', aggregation: 'sum' },
      { id: crypto.randomUUID(), type: 'lineChart', title: 'Monthly Trend', xField: 'Month', yField: 'Sales', aggregation: 'sum' },
      { id: crypto.randomUUID(), type: 'card', title: 'Total Profit', xField: 'Profit', yField: 'Profit', aggregation: 'sum' },
    ])
  }

  const generateMExpression = (): string => {
    if (!csvData) return 'let\n    Source = #table({}, {})\nin\n    Source'

    const headers = csvData.headers
    const typeDefs = headers
      .map((h) => `#"${h}" = ${columnTypes[h] === 'quantitative' ? 'Number.Type' : 'Text.Type'}`)
      .join(', ')

    const rows = csvData.rows
      .map((row) => {
        const values = headers.map((h) => {
          const val = row[h]
          if (columnTypes[h] === 'quantitative') {
            const num = Number(val)
            return isNaN(num) ? 'null' : String(num)
          }
          return `"${String(val).replace(/"/g, '""')}"`
        })
        return `        {${values.join(', ')}}`
      })
      .join(',\n')

    return `let\n    Source = #table(\n        type table [${typeDefs}],\n        {\n${rows}\n        }\n    )\nin\n    Source`
  }

  const handleExport = async () => {
    if (!csvData) return
    const zip = new JSZip()

    // ── Report artifact ──
    const reportRoot = zip.folder('MyReport.Report')!

    // Entry point: definition.pbir (links report → semantic model)
    reportRoot.file('definition.pbir', JSON.stringify({
      $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json',
      version: '4.0',
      datasetReference: {
        byPath: { path: '../MyReport.SemanticModel' },
      },
    }, null, 2))

    // PBIR definition folder (replaces legacy report.json at root)
    const def = reportRoot.folder('definition')!

    // version.json — REQUIRED by PBI Desktop PBIR loader
    def.file('version.json', JSON.stringify({
      $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/versionMetadata/1.0.0/schema.json',
      version: '1.0.0',
    }, null, 2))

    // report.json — report-level config
    def.file('report.json', JSON.stringify({
      $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/report/1.0.0/schema.json',
      themeCollection: {
        baseTheme: {
          name: 'CY24SU06',
          reportVersionAtImport: '5.55',
          type: 'SharedResources',
        },
      },
      layoutOptimization: 'None',
    }, null, 2))

    // Pages
    const pagesFolder = def.folder('pages')!

    // pages.json — page ordering metadata
    pagesFolder.file('pages.json', JSON.stringify({
      $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/pagesMetadata/1.0.0/schema.json',
      pageOrder: ['ReportPage1'],
      activePageName: 'ReportPage1',
    }, null, 2))

    // Page 1
    const page1 = pagesFolder.folder('ReportPage1')!

    page1.file('page.json', JSON.stringify({
      $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/1.0.0/schema.json',
      name: 'ReportPage1',
      displayName: 'Overview',
      displayOption: 'FitToPage',
      height: 720,
      width: 1280,
    }, null, 2))

    // Visuals — each in its own subfolder
    if (visuals.length > 0) {
      const visualsFolder = page1.folder('visuals')!
      visuals.forEach((v, i) => {
        const vizJson = buildVisualJson(v, i)
        const vizName = (vizJson as { name: string }).name
        const vizFolder = visualsFolder.folder(vizName)!
        vizFolder.file('visual.json', JSON.stringify(vizJson, null, 2))
      })
    }

    // ── Semantic model artifact ──
    const modelFolder = zip.folder('MyReport.SemanticModel')!

    // Collect measures from card visuals as DAX measures
    const daxMeasures = visuals
      .filter((v) => v.type === 'card')
      .map((v) => ({
        name: v.title,
        expression: `${v.aggregation.toUpperCase()}(Data[${v.yField}])`,
      }))

    const tomModel = {
      compatibilityLevel: 1567,
      model: {
        culture: 'en-US',
        dataAccessOptions: { legacyRedirects: true, returnErrorValuesAsNull: true },
        defaultPowerBIDataSourceVersion: 'powerBI_V3',
        tables: [
          {
            name: 'Data',
            columns: csvData.headers.map((h) => ({
              name: h,
              dataType: columnTypes[h] === 'quantitative' ? 'double' : 'string',
              sourceColumn: h,
              summarizeBy: columnTypes[h] === 'quantitative' ? 'sum' : 'none',
              annotations: [{ name: 'SummarizationSetBy', value: 'Automatic' }],
            })),
            measures: daxMeasures,
            partitions: [
              {
                name: 'Data',
                mode: 'import',
                source: { type: 'm', expression: [generateMExpression()] },
              },
            ],
          },
        ],
      },
    }

    modelFolder.file('model.bim', JSON.stringify(tomModel, null, 2))
    modelFolder.file('definition.pbism', JSON.stringify({
      version: '1.0',
      settings: {},
    }, null, 2))

    // .platform metadata files
    reportRoot.file('.platform', JSON.stringify({
      $schema: 'https://developer.microsoft.com/json-schemas/fabric/gitIntegration/platformProperties/2.0.0/schema.json',
      metadata: { type: 'Report', displayName: 'MyReport' },
      config: { version: '2.0', logicalId: crypto.randomUUID() },
    }, null, 2))

    modelFolder.file('.platform', JSON.stringify({
      $schema: 'https://developer.microsoft.com/json-schemas/fabric/gitIntegration/platformProperties/2.0.0/schema.json',
      metadata: { type: 'SemanticModel', displayName: 'MyReport' },
      config: { version: '2.0', logicalId: crypto.randomUUID() },
    }, null, 2))

    const blob = await zip.generateAsync({ type: 'blob' })
    saveAs(blob, 'MyReport.pbir.zip')
  }

  const hasConfig = csvData && visuals.length > 0

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1
          className="text-text-primary mb-1"
          style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em' }}
        >
          PBIR Export
        </h1>
        <p className="text-sm text-text-secondary">
          Generate a Power BI report with embedded data, auto-configured visuals, and DAX measures.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Data source */}
          <div className="surface p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="label">Data source</span>
              <button onClick={loadDemo} className="text-xs text-accent hover:text-accent-hover" style={{ fontFamily: 'var(--font-display)' }}>
                Load demo
              </button>
            </div>
            <CSVUploader onParsed={(data) => { setCsvData(data); setVisuals([]) }} compact />
            {csvData && <DataTable headers={csvData.headers} rows={csvData.rows} maxRows={3} />}
          </div>

          {/* Visuals */}
          {csvData && (
            <div className="surface p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="label">Visuals</span>
                <button
                  onClick={addVisual}
                  className="text-xs text-accent hover:text-accent-hover flex items-center gap-1"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {visuals.map((v) => (
                <div key={v.id} className="p-3 rounded-md bg-bg-primary border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <input
                      value={v.title}
                      onChange={(e) => updateVisual(v.id, { title: e.target.value })}
                      className="text-xs font-medium text-text-primary bg-transparent border-none outline-none"
                      style={{ fontFamily: 'var(--font-display)' }}
                    />
                    <button onClick={() => removeVisual(v.id)} className="text-text-muted hover:text-error">
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={v.type} onChange={(e) => updateVisual(v.id, { type: e.target.value as VisualConfig['type'] })} className="input-field text-xs !py-1">
                      {VISUAL_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                    <select value={v.aggregation} onChange={(e) => updateVisual(v.id, { aggregation: e.target.value as VisualConfig['aggregation'] })} className="input-field text-xs !py-1">
                      {AGGREGATIONS.map((a) => <option key={a} value={a}>{a.toUpperCase()}</option>)}
                    </select>
                    <select value={v.xField} onChange={(e) => updateVisual(v.id, { xField: e.target.value })} className="input-field text-xs !py-1">
                      {csvData.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <select value={v.yField} onChange={(e) => updateVisual(v.id, { yField: e.target.value })} className="input-field text-xs !py-1">
                      {csvData.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                </div>
              ))}

              {visuals.length > 0 && (
                <button onClick={handleExport} className="btn-primary w-full flex items-center justify-center gap-2">
                  <Download size={14} /> Export PBIR Package
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right panel — preview */}
        <div className="lg:col-span-3">
          {hasConfig ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              {/* Report preview */}
              <div className="surface p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="label">Report preview</span>
                  <button
                    onClick={() => setShowJson(!showJson)}
                    className="text-xs text-accent hover:text-accent-hover flex items-center gap-1"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    <Code2 size={12} /> {showJson ? 'Hide' : 'Show'} JSON
                  </button>
                </div>

                {/* Visual cards */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {visuals.map((v) => (
                    <div key={v.id} className="p-3 rounded-md bg-bg-primary border border-border">
                      <div className="flex items-center gap-1.5 mb-1">
                        <BarChart3 size={10} className="text-pbir" />
                        <p className="text-xs font-medium text-text-primary" style={{ fontFamily: 'var(--font-display)' }}>{v.title}</p>
                      </div>
                      <p className="text-[10px] text-text-muted" style={{ fontFamily: 'var(--font-mono)' }}>
                        {VISUAL_TYPES.find((t) => t.value === v.type)?.label} | {v.aggregation}({v.yField})
                      </p>
                    </div>
                  ))}
                </div>

                {/* Model summary */}
                <div className="flex items-center gap-2 text-xs text-text-secondary mb-3">
                  <Database size={12} className="text-pbir" />
                  <span style={{ fontFamily: 'var(--font-mono)' }}>Data</span>
                  <span className="text-text-muted">|</span>
                  <span>{csvData!.headers.length} columns</span>
                  <span className="text-text-muted">|</span>
                  <span>{csvData!.rows.length} rows embedded</span>
                </div>

                {showJson && (
                  <div className="space-y-3">
                    {visuals.length > 0 && (
                      <div>
                        <p className="text-[10px] text-text-muted mb-1" style={{ fontFamily: 'var(--font-mono)' }}>visual.json (first)</p>
                        <pre className="p-3 text-xs text-text-secondary overflow-auto max-h-40 bg-bg-primary rounded-md border border-border m-0" style={{ fontFamily: 'var(--font-mono)' }}>
                          {JSON.stringify(buildVisualJson(visuals[0], 0), null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* File structure */}
              <div className="surface p-4">
                <span className="label block mb-2">File structure</span>
                <pre className="text-xs text-text-secondary leading-relaxed m-0" style={{ fontFamily: 'var(--font-mono)' }}>
{`MyReport.pbir.zip/
├── MyReport.Report/
│   ├── .platform
│   ├── definition.pbir
│   └── definition/
│       ├── version.json
│       ├── report.json
│       └── pages/
│           ├── pages.json
│           └── ReportPage1/
│               ├── page.json
│               └── visuals/
${visuals.map((v, i) => {
  const name = v.id.replace(/-/g, '').slice(0, 20)
  const prefix = i < visuals.length - 1 ? '│                   ├──' : '│                   └──'
  return `${prefix} ${name}/\n│                   │   └── visual.json`
}).join('\n')}
└── MyReport.SemanticModel/
    ├── .platform
    ├── definition.pbism
    └── model.bim (${csvData?.rows.length || 0} rows)`}
                </pre>
              </div>
            </motion.div>
          ) : (
            <div className="surface p-16 flex flex-col items-center justify-center text-center">
              <Database size={32} className="text-text-muted mb-3 opacity-40" />
              <p
                className="text-lg text-text-muted mb-1"
                style={{ fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '-0.02em' }}
              >
                No report configured
              </p>
              <p className="text-xs text-text-muted">
                Upload data and add visuals to generate a PBIR package.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
