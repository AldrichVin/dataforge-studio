import { useEffect, useRef, useState } from 'react'
import embed from 'vega-embed'
import { Download } from 'lucide-react'

interface VegaChartProps {
  spec: object
  width?: number
  height?: number
}

export function VegaChart({ spec, width, height }: VegaChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<{ view: { toImageURL: (type: string, scaleFactor?: number) => Promise<string> } } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const fullSpec = {
      ...spec,
      width: width || 'container',
      height: height || 300,
      autosize: { type: 'fit', contains: 'padding' },
    }

    embed(containerRef.current, fullSpec as never, {
      actions: false,
      theme: 'dark',
      renderer: 'svg',
    })
      .then((result) => {
        viewRef.current = result as never
        setError(null)
      })
      .catch((err) => {
        setError(err.message)
      })
  }, [spec, width, height])

  const handleExport = async (format: 'png' | 'svg') => {
    if (!viewRef.current) return
    const url = await viewRef.current.view.toImageURL(format, 2)
    const a = document.createElement('a')
    a.href = url
    a.download = `chart.${format}`
    a.click()
  }

  if (error) {
    return (
      <div className="p-4 rounded-lg bg-error/10 border border-error/30 text-error text-sm">
        Chart error: {error}
      </div>
    )
  }

  return (
    <div className="relative group">
      <div ref={containerRef} className="w-full" />
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => handleExport('png')}
          className="p-1.5 rounded bg-bg-primary/80 border border-border text-text-secondary hover:text-text-primary text-xs flex items-center gap-1"
        >
          <Download size={12} /> PNG
        </button>
        <button
          onClick={() => handleExport('svg')}
          className="p-1.5 rounded bg-bg-primary/80 border border-border text-text-secondary hover:text-text-primary text-xs flex items-center gap-1"
        >
          <Download size={12} /> SVG
        </button>
      </div>
    </div>
  )
}
