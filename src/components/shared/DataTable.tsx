/**
 * DataTable - Reusable table component with loading and empty states
 * Provides consistent table styling across the application
 */

import { ReactNode } from 'react'
import { RefreshCw, LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface Column<T> {
  key: string
  header: string
  className?: string
  headerClassName?: string
  render: (item: T, index: number) => ReactNode
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  keyExtractor: (item: T, index: number) => string | number
  isLoading?: boolean
  emptyIcon?: LucideIcon
  emptyMessage?: string
  emptyAction?: ReactNode
  loadingMessage?: string
  className?: string
  rowClassName?: string | ((item: T, index: number) => string)
  onRowClick?: (item: T) => void
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyIcon: EmptyIcon,
  emptyMessage = 'No data found',
  emptyAction,
  loadingMessage = 'Loading...',
  className,
  rowClassName,
  onRowClick,
}: DataTableProps<T>) {
  return (
    <div className={cn('bg-white rounded-lg border border-border overflow-hidden', className)}>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    'px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider',
                    column.headerClassName
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">{loadingMessage}</p>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center">
                  {EmptyIcon && (
                    <EmptyIcon className="w-12 h-12 mx-auto text-muted-foreground/50" />
                  )}
                  <p className="mt-2 text-sm text-muted-foreground">{emptyMessage}</p>
                  {emptyAction && <div className="mt-4">{emptyAction}</div>}
                </td>
              </tr>
            ) : (
              data.map((item, index) => (
                <tr
                  key={keyExtractor(item, index)}
                  className={cn(
                    'hover:bg-muted/30 transition-colors',
                    typeof rowClassName === 'function' ? rowClassName(item, index) : rowClassName,
                    onRowClick && 'cursor-pointer'
                  )}
                  onClick={() => onRowClick?.(item)}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn('px-4 py-4', column.className)}
                    >
                      {column.render(item, index)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
