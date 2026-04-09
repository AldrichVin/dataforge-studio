import { useState } from 'react'
import { X, Check } from 'lucide-react'
import { getApiKey, setApiKey, clearApiKey } from '@/lib/api'

interface ApiKeyModalProps {
  onClose: () => void
}

export function ApiKeyModal({ onClose }: ApiKeyModalProps) {
  const existing = getApiKey()
  const [key, setKey] = useState(existing || '')
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    if (key.trim()) {
      setApiKey(key.trim())
    } else {
      clearApiKey()
    }
    setSaved(true)
    setTimeout(() => onClose(), 800)
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="surface-raised p-6 w-full max-w-sm mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3
            className="text-sm text-text-primary m-0"
            style={{ fontFamily: 'var(--font-display)', fontWeight: 600 }}
          >
            API Key
          </h3>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-text-secondary mb-4 leading-relaxed">
          Enter your Anthropic API key for live generation. Stored in localStorage only.
        </p>

        <input
          type="password"
          className="input-field mb-4"
          placeholder="sk-ant-..."
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />

        <div className="flex gap-2">
          <button onClick={handleSave} className="btn-primary flex items-center gap-2">
            {saved ? <Check size={14} /> : null}
            {saved ? 'Saved' : 'Save'}
          </button>
          <button
            onClick={() => { clearApiKey(); setKey(''); }}
            className="btn-secondary"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  )
}
