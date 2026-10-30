import React from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown 
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { EmptyState } from './EmptyState';
import { LucideIcon, Search } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  cell?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  className?: string;
  headerClassName?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor?: (item: T) => string;
  emptyMessage?: string;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: LucideIcon;
  selectedIds?: string[];
  onSelectRow?: (id: string, selected: boolean) => void;
  onSelectAll?: (selected: boolean) => void;
  sortColumn?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (columnKey: string) => void;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onLimitChange?: (limit: number) => void;
  };
  onRowClick?: (item: T) => void;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor = (item: any, idx?: number) => item?.id || String(idx),
  emptyMessage,
  isLoading = false,
  emptyTitle = 'No data found',
  emptyDescription = 'There are no items matching your criteria.',
  emptyIcon = Search,
  selectedIds,
  onSelectRow,
  onSelectAll,
  sortColumn,
  sortOrder,
  onSort,
  pagination,
  onRowClick,
  className,
}: DataTableProps<T>) {
  // Defensive array extraction: handles raw arrays, paginated wrappers, or unexpected objects
  const tableData: T[] = Array.isArray(data)
    ? data
    : Array.isArray((data as any)?.data)
    ? (data as any).data
    : Array.isArray((data as any)?.items)
    ? (data as any).items
    : [];

  const isSelectable = !!selectedIds && !!onSelectRow;
  const isAllSelected =
    tableData.length > 0 && isSelectable && tableData.every((row) => selectedIds.includes(keyExtractor(row)));
  const isSomeSelected =
    isSelectable &&
    tableData.some((row) => selectedIds.includes(keyExtractor(row))) &&
    !isAllSelected;

  const renderSortIcon = (columnKey: string) => {
    if (sortColumn !== columnKey) {
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 transition-opacity ml-1.5" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-accent ml-1.5" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-accent ml-1.5" />
    );
  };

  return (
    <div className={cn('rounded-xl border border-white/5 bg-surface-card overflow-hidden shadow-card', className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-white/5 bg-surface/50 text-text-secondary uppercase tracking-wider font-semibold">
              {isSelectable && (
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = isSomeSelected;
                    }}
                    onChange={(e) => onSelectAll && onSelectAll(e.target.checked)}
                    className="w-4 h-4 rounded border-white/20 bg-surface checked:bg-accent focus:ring-accent cursor-pointer accent-indigo-600"
                  />
                </th>
              )}

              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && onSort && onSort(col.key)}
                  className={cn(
                    'py-3.5 px-4',
                    col.sortable && 'cursor-pointer select-none group hover:text-text-primary transition-colors',
                    col.headerClassName
                  )}
                >
                  <div className="flex items-center">
                    {col.header}
                    {col.sortable && renderSortIcon(col.key)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-white/5 text-text-primary">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, rIdx) => (
                <tr key={rIdx} className="animate-pulse">
                  {isSelectable && (
                    <td className="py-4 px-4">
                      <div className="w-4 h-4 bg-white/5 rounded" />
                    </td>
                  )}
                  {columns.map((col, cIdx) => (
                    <td key={cIdx} className="py-4 px-4">
                      <div className="h-4 bg-white/5 rounded w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            ) : tableData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (isSelectable ? 1 : 0)}
                  className="py-12 px-4"
                >
                  <EmptyState
                    icon={emptyIcon}
                    title={emptyTitle}
                    description={emptyDescription}
                  />
                </td>
              </tr>
            ) : (
              tableData.map((row, idx) => {
                const id = keyExtractor(row);
                const isSelected = selectedIds?.includes(id);

                return (
                  <tr
                    key={id}
                    onClick={() => onRowClick && onRowClick(row)}
                    className={cn(
                      'transition-colors group hover:bg-surface-hover/70',
                      isSelected && 'bg-accent/5',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {isSelectable && (
                      <td
                        className="py-3.5 px-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => onSelectRow(id, e.target.checked)}
                          className="w-4 h-4 rounded border-white/20 bg-surface checked:bg-accent focus:ring-accent cursor-pointer accent-indigo-600"
                        />
                      </td>
                    )}

                    {columns.map((col) => (
                      <td key={col.key} className={cn('py-3.5 px-4', col.className)}>
                        {col.cell ? col.cell(row, idx) : (row as any)[col.key]}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-white/5 bg-surface/30 text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <span>
              Showing{' '}
              <strong className="text-text-primary">
                {Math.min((pagination.page - 1) * pagination.limit + 1, pagination.total)}
              </strong>{' '}
              to{' '}
              <strong className="text-text-primary">
                {Math.min(pagination.page * pagination.limit, pagination.total)}
              </strong>{' '}
              of <strong className="text-text-primary">{pagination.total}</strong> results
            </span>

            {pagination.onLimitChange && (
              <select
                value={pagination.limit}
                onChange={(e) => pagination.onLimitChange!(Number(e.target.value))}
                className="ml-3 px-2 py-1 bg-surface border border-white/10 rounded text-text-primary focus:outline-none"
              >
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              className="p-1.5 rounded-lg border border-white/5 bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 py-1 text-xs font-semibold text-text-primary">
              Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            </span>

            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              className="p-1.5 rounded-lg border border-white/5 bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
