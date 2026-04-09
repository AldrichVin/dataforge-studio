import { useState } from 'react'
import { Code2, Copy, Check } from 'lucide-react'

interface SpecEditorProps {
  spec: object
  onChange?: (spec: object) => void
  label?: string
}

export function SpecEditor({ spec, onChange, label = 'Vega-Lite Spec' }: SpecEditorProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [text, setText] = useState(JSON.stringify(spec, null, 2))
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleApply = () => {
    try {
      const parsed = JSON.parse(text)
      setError(null)
      onChange?.(parsed)
      setIsEditing(false)
    } catch {
      setError('Invalid JSON')
    }
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(JSON.stringify(spec, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-bg-tertiary border-b border-border">
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <Code2 size={14} />
          {label}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="text-xs text-text-muted hover:text-text-primary flex items-center gap-1"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          {onChange && (
            <button
              onClick={() => {
                if (isEditing) {
                  handleApply()
                } else {
                  setText(JSON.stringify(spec, null, 2))
                  setIsEditing(true)
                }
              }}
              className="text-xs text-accent hover:text-accent-hover"
            >
              {isEditing ? 'Apply' : 'Edit'}
            </button>
          )}
        </div>
      </div>
      {isEditing ? (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-64 p-3 bg-bg-primary text-text-primary text-xs resize-none outline-none border-none"
            style={{ fontFamily: 'var(--font-mono)' }}
            spellCheck={false}
          />
          {error && (
            <div className="px-3 py-1.5 text-xs text-error bg-error/10 border-t border-border">
              {error}
            </div>
          )}
        </>
      ) : (
        <pre className="p-3 text-xs text-text-secondary overflow-auto max-h-48 bg-bg-primary m-0" style={{ fontFamily: 'var(--font-mono)' }}>
          {JSON.stringify(spec, null, 2)}
        </pre>
      )}
    </div>
  )
}
