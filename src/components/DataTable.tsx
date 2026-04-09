interface DataTableProps {
  headers: string[]
  rows: Record<string, string>[]
  maxRows?: number
}

export function DataTable({ headers, rows, maxRows = 10 }: DataTableProps) {
  const displayRows = rows.slice(0, maxRows)

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-bg-tertiary">
            {headers.map((h) => (
              <th
                key={h}
                className="px-3 py-2 text-left text-text-secondary font-medium whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row, i) => (
            <tr
              key={i}
              className="border-t border-border hover:bg-bg-tertiary transition-colors"
            >
              {headers.map((h) => (
                <td key={h} className="px-3 py-1.5 text-text-primary whitespace-nowrap">
                  {row[h]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > maxRows && (
        <div className="px-3 py-1.5 text-xs text-text-muted bg-bg-tertiary border-t border-border">
          Showing {maxRows} of {rows.length} rows
        </div>
      )}
    </div>
  )
}
