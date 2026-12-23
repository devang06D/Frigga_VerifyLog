import { cn } from "../../utils/cn";

export default function DataTable({
  columns,
  data,
  rowKey,
  onRowClick,
  emptyContent,
  className
}) {
  if (!data || data.length === 0) {
    return emptyContent || null;
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-surface",
        className
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-sidebar/60 text-xs font-semibold uppercase tracking-wide text-muted">
              {columns.map(column => (
                <th
                  key={column.key}
                  className={cn("px-4 py-3 whitespace-nowrap", column.headerClassName)}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {data.map((row, rowIndex) => {
              const key = typeof rowKey === "function"
                ? rowKey(row, rowIndex)
                : row[rowKey] ?? rowIndex;

              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "transition-colors hover:bg-surface-hover/60",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {columns.map(column => (
                    <td
                      key={column.key}
                      className={cn("px-4 py-3.5 align-middle", column.cellClassName)}
                    >
                      {column.render
                        ? column.render(row)
                        : row[column.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
