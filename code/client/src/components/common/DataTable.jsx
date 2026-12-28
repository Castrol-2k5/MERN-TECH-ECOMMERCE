import { Fragment } from 'react';
import { DataTablePagination } from './DataTablePagination.jsx';
import { EmptyState } from './EmptyState.jsx';
import { Skeleton } from './Skeleton.jsx';

/**
 * Standardized DataTable for TechOne Portal & Storefront.
 * Column config:
 *  - key: string (unique column key, also default field lookup)
 *  - header: ReactNode (always rendered single-line with whitespace-nowrap)
 *  - align: 'left' | 'right' | 'center'
 *  - nowrap: boolean (default true! enforces single-line cells so codes/dates/money/badges never wrap)
 *  - numeric: boolean (applies tabular-nums + right alignment)
 *  - truncate: boolean (when true, sets nowrap=false-free single-line truncation with maxWidth)
 *  - maxWidth: string (e.g. 'max-w-[240px]', used when truncate=true)
 *  - render: (row, rowIndex) => ReactNode
 *  - title: (row) => string (optional tooltip for truncated cells)
 *  - className / headerClassName: string
 */
export const DataTable = ({
  columns = [],
  data = [],
  rowKey = (row, idx) => row._id || row.id || idx,
  theme = 'dark',
  loading = false,
  loadingRows = 5,
  emptyTitle = 'Không có dữ liệu',
  emptyDescription = 'Chưa có bản ghi nào phù hợp với bộ lọc hiện tại.',
  emptyActionLabel,
  onEmptyAction,
  onRowClick,
  isRowSelected,
  renderExpandedRow,
  pagination,
  stickyHeader = true,
  maxHeightClass = 'max-h-[68vh]',
  ariaLabel = 'Bảng dữ liệu',
  className = ''
}) => {
  const isDark = theme === 'dark';

  const getAlignClass = (col) => {
    if (col.align === 'right' || (col.numeric && !col.align)) return 'text-right';
    if (col.align === 'center') return 'text-center';
    return 'text-left';
  };

  return (
    <div
      className={`rounded-2xl border overflow-hidden ${
        isDark
          ? 'bg-slate-900/95 border-slate-800 shadow-xs'
          : 'bg-white border-slate-200 shadow-xs'
      } ${className}`}
    >
      <div
        tabIndex={0}
        role="region"
        aria-label={ariaLabel}
        className={`overflow-x-auto overflow-y-auto scrollbar-thin focus-visible:outline-2 focus-visible:outline-blue-500 ${maxHeightClass}`}
      >
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead
            className={`${stickyHeader ? 'sticky top-0 z-10' : ''} ${
              isDark ? 'bg-slate-950/95 backdrop-blur-xs' : 'bg-slate-50'
            }`}
          >
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`py-3 px-4 text-xs font-bold uppercase tracking-wider whitespace-nowrap border-b ${
                    isDark
                      ? 'text-slate-300 border-slate-800'
                      : 'text-slate-600 border-slate-200'
                  } ${getAlignClass(col)} ${col.headerClassName || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: loadingRows }).map((_, idx) => (
                <tr key={`sk-${idx}`}>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-3.5 px-4 border-b ${
                        isDark ? 'border-slate-800/70' : 'border-slate-100'
                      }`}
                    >
                      <Skeleton theme={theme} className="h-4 w-full max-w-[140px]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={Math.max(1, columns.length)}>
                  <EmptyState
                    theme={theme}
                    title={emptyTitle}
                    description={emptyDescription}
                    actionLabel={emptyActionLabel}
                    onAction={onEmptyAction}
                  />
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => {
                const key = typeof rowKey === 'function' ? rowKey(row, rowIndex) : row[rowKey];
                const selected = typeof isRowSelected === 'function' ? isRowSelected(row) : false;
                const expandedContent =
                  typeof renderExpandedRow === 'function' ? renderExpandedRow(row, rowIndex) : null;

                return (
                  <Fragment key={key}>
                    <tr
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`transition-colors ${
                        onRowClick ? 'cursor-pointer' : ''
                      } ${
                        selected
                          ? isDark
                            ? 'bg-blue-500/10'
                            : 'bg-blue-50/80'
                          : isDark
                          ? 'hover:bg-slate-800/50'
                          : 'hover:bg-slate-50/90'
                      }`}
                    >
                      {columns.map((col) => {
                        const rawValue = col.render ? col.render(row, rowIndex) : row[col.key];
                        const cellTitle =
                          typeof col.title === 'function'
                            ? col.title(row)
                            : col.truncate && typeof rawValue === 'string'
                            ? rawValue
                            : undefined;

                        const nowrapClass = col.wrap
                          ? ''
                          : col.truncate
                          ? `truncate ${col.maxWidth || 'max-w-[240px]'}`
                          : 'whitespace-nowrap';

                        return (
                          <td
                            key={col.key}
                            title={cellTitle}
                            className={`py-3 px-4 border-b align-middle ${
                              isDark
                                ? 'border-slate-800/70 text-slate-200'
                                : 'border-slate-100 text-slate-800'
                            } ${getAlignClass(col)} ${col.numeric ? 'tabular-nums font-semibold' : ''} ${nowrapClass} ${col.className || ''}`}
                          >
                            {rawValue ?? '—'}
                          </td>
                        );
                      })}
                    </tr>
                    {expandedContent && (
                      <tr>
                        <td
                          colSpan={Math.max(1, columns.length)}
                          className={`p-0 border-b ${
                            isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50/70'
                          }`}
                        >
                          {expandedContent}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <DataTablePagination
          variant={isDark ? 'dark' : 'light'}
          {...pagination}
        />
      )}
    </div>
  );
};

export default DataTable;
