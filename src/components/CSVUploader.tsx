import { useCallback, useState } from 'react'
import { Upload, FileSpreadsheet, X } from 'lucide-react'
import type { ParsedCSV } from '@/lib/csv'
import { parseCSV } from '@/lib/csv'

interface CSVUploaderProps {
  onParsed: (data: ParsedCSV) => void
  compact?: boolean
}

export function CSVUploader({ onParsed, compact = false }: CSVUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.endsWith('.csv')) {
        setError('Please upload a CSV file')
        return
      }
      setError(null)
      setFileName(file.name)
      try {
        const parsed = await parseCSV(file)
        onParsed(parsed)
      } catch {
        setError('Failed to parse CSV file')
      }
    },
    [onParsed]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleClear = () => {
    setFileName(null)
    setError(null)
  }

  if (fileName && !error) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-tertiary border border-border text-sm">
        <FileSpreadsheet size={16} className="text-success shrink-0" />
        <span className="text-text-primary truncate">{fileName}</span>
        <button
          onClick={handleClear}
          className="ml-auto text-text-muted hover:text-text-primary shrink-0"
        >
          <X size={14} />
        </button>
      </div>
    )
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`relative border-2 border-dashed rounded-lg transition-all cursor-pointer ${
        isDragging
          ? 'border-accent bg-accent-muted'
          : 'border-border hover:border-border-hover'
      } ${compact ? 'p-4' : 'p-8'}`}
    >
      <input
        type="file"
        accept=".csv"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFile(file)
        }}
        className="absolute inset-0 opacity-0 cursor-pointer"
      />
      <div className="flex flex-col items-center gap-2 text-center pointer-events-none">
        <Upload size={compact ? 18 : 24} className="text-text-muted" />
        <p className={`text-text-secondary ${compact ? 'text-xs' : 'text-sm'}`}>
          Drop a CSV here or click to browse
        </p>
        {error && <p className="text-error text-xs">{error}</p>}
      </div>
    </div>
  )
}
