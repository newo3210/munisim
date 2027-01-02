import { useEffect, useRef } from 'react'

// Data table props - header row plus body rows of already formatted strings.
type DataTableProps = {
  data: string[][]
}

// Updating data table - flashes cells whose value changed since the last render.
export function DataTable({ data }: DataTableProps) {
  const ref = useRef<HTMLTableElement>(null)
  const prev = useRef(data)

  useEffect(() => {
    const rows = ref.current?.querySelectorAll('tr') ?? []
    for (let i = 1; i < data.length; i++) {
      const cells = rows[i]?.querySelectorAll('td')
      if (!cells) continue
      for (let j = 0; j < data[i].length; j++) {
        const cell = cells[j]
        if (cell && prev.current[i]?.[j] !== data[i][j]) {
          cell.classList.remove('cui-cell-changed')
          void cell.offsetWidth
          cell.classList.add('cui-cell-changed')
        }
      }
    }
    prev.current = data
  }, [data])

  return (
    <table ref={ref} className="cui-table">
      <tbody>
        {data.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) =>
              i === 0 ? (
                <th key={j}>{cell}</th>
              ) : (
                <td key={j} tabIndex={0}>
                  {cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
