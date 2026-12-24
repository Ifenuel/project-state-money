import { useMemo, useState, type ReactNode } from 'react'

export interface Column<T> {
  key: string
  header: string
  align?: 'left' | 'right'
  sortValue: (row: T) => string | number
  render: (row: T) => ReactNode
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  initialSort,
}: {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string
  initialSort?: { key: string; direction: 'asc' | 'desc' }
}) {
  const [sort, setSort] = useState(
    initialSort ?? { key: columns[0]?.key ?? '', direction: 'asc' as const },
  )

  const sorted = useMemo(() => {
    const column = columns.find((item) => item.key === sort.key) ?? columns[0]
    if (!column) return rows
    const copy = [...rows]
    copy.sort((a, b) => {
      const left = column.sortValue(a)
      const right = column.sortValue(b)
      const compared =
        typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left).localeCompare(String(right))
      return sort.direction === 'asc' ? compared : -compared
    })
    return copy
  }, [columns, rows, sort])

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] border-collapse text-left text-[0.88rem]">
        <thead>
          <tr className="border-b border-[#E5E7EB]">
            {columns.map((column) => {
              const active = sort.key === column.key
              return (
                <th
                  key={column.key}
                  scope="col"
                  className={`px-2 py-2 font-semibold whitespace-nowrap ${
                    column.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  <button
                    type="button"
                    className="inline-flex items-center gap-1"
                    onClick={() =>
                      setSort((current) =>
                        current.key === column.key
                          ? {
                              key: column.key,
                              direction: current.direction === 'asc' ? 'desc' : 'asc',
                            }
                          : { key: column.key, direction: 'desc' },
                      )
                    }
                  >
                    {column.header}
                    <span aria-hidden="true">{active ? (sort.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={rowKey(row)} className="border-b border-[#E5E7EB]">
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-2 py-2 tabular-nums ${
                    column.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-2 py-6">
                No states match this search.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  )
}
