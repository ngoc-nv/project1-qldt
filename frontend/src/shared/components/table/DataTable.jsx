export function DataTable({
  columns,
  rows = [],
  getRowId = (row) => row.id,
  selectedIds = [],
  onToggleSelect,
  onRowClick,
  selectable = true,
  selectHeaderLabel = "Xóa",
  isLoading = false,
  emptyText = "Không tìm thấy dữ liệu phù hợp",
  styles,
}) {
  const totalCols = columns.length + (selectable ? 1 : 0);

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>
                <span>{col.header}</span>
              </th>
            ))}
            {selectable && (
              <th>
                <span>{selectHeaderLabel}</span>
              </th>
            )}
          </tr>
        </thead>

        <tbody className={styles.tableBody}>
          {rows.length > 0 ? (
            rows.map((row) => {
              const rowId = getRowId(row);
              const isChecked = selectedIds.includes(rowId);

              return (
                <tr
                  key={rowId}
                  onClick={() => onRowClick?.(row)}
                  className={styles.tableRow}
                  title="Nhấn để xem chi tiết"
                >
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? (
                        col.render(row)
                      ) : (
                        <span>{row[col.key]}</span>
                      )}
                    </td>
                  ))}

                  {selectable && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          e.stopPropagation();
                          onToggleSelect?.(rowId, e.target.checked);
                        }}
                        className={styles.deleteBtn}
                      />
                    </td>
                  )}
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={totalCols} className={styles.emptyRow}>
                {isLoading ? "Đang tải dữ liệu..." : emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
