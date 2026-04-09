import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

const TOOLS = [
  {
    path: '/nl2vis',
    title: 'NL \u2192 Chart',
    description: 'Describe what you want to see. The system generates a Vega-Lite visualization from your CSV data.',
    tag: '01',
    accent: '#d4943a',
  },
  {
    path: '/report-gen',
    title: 'Report Generator',
    description: 'Produces a multi-section analytical report with narrative insights and embedded charts.',
    tag: '02',
    accent: '#4a9ead',
  },
  {
    path: '/pbi-export',
    title: 'PBIR Export',
    description: 'Generates Power BI Enhanced Report Format files. Configure visuals, download the JSON package.',
    tag: '03',
    accent: '#7b8fe0',
  },
  {
    path: '/dashboard',
    title: 'SQL Dashboard',
    description: 'Loads CSV into an in-browser SQLite database. Write queries, get charts. No server needed.',
    tag: '04',
    accent: '#5cb870',
  },
]

export function LandingPage() {
  return (
    <div className="max-w-5xl mx-auto px-6">
      {/* Hero — asymmetric, left-aligned, dramatic type scale */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="pt-24 pb-20 max-w-3xl"
      >
        <p
          className="text-text-muted mb-6 text-xs tracking-widest uppercase"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Data visualization toolkit
        </p>
        <h1
          className="text-text-primary mb-6 leading-[1.05]"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.5rem, 5vw, 3.75rem)',
            fontWeight: 700,
            letterSpacing: '-0.04em',
          }}
        >
          Turn any CSV into
          <br />
          charts, reports, and
          <br />
          Power BI exports<span style={{ color: 'var(--color-accent)' }}>.</span>
        </h1>
        <p className="text-text-secondary text-base leading-relaxed max-w-lg">
          Four tools for working with data — from natural language queries to structured SQL.
          Everything runs in the browser. Bring your own API key for AI features, or explore
          with built-in demos.
        </p>
      </motion.div>

      {/* Tools — asymmetric list, not a grid */}
      <div className="border-t border-border">
        {TOOLS.map((tool, i) => (
          <motion.div
            key={tool.path}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.08 }}
          >
            <Link
              to={tool.path}
              className="group flex items-baseline gap-6 py-6 border-b border-border no-underline transition-colors hover:bg-bg-card/50"
              style={{ paddingLeft: '1rem', paddingRight: '1rem' }}
            >
              <span
                className="text-text-muted text-xs shrink-0"
                style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}
              >
                {tool.tag}
              </span>
              <div className="flex-1 min-w-0">
                <h2
                  className="text-text-primary mb-1 group-hover:text-accent transition-colors"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.375rem',
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    margin: 0,
                    lineHeight: 1.3,
                  }}
                >
                  {tool.title}
                </h2>
                <p className="text-text-secondary text-sm leading-relaxed m-0">
                  {tool.description}
                </p>
              </div>
              <ArrowRight
                size={18}
                className="text-text-muted group-hover:text-accent shrink-0 transition-all group-hover:translate-x-1"
              />
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="py-12">
        <p className="text-xs text-text-muted" style={{ fontFamily: 'var(--font-display)' }}>
          Built with React, Vega-Lite, and the Anthropic API. No data leaves your browser unless you
          use AI features.
        </p>
      </div>
    </div>
  )
}
