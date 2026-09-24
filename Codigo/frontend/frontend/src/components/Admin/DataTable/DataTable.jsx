import './DataTable.css'

/** Tabela genérica usada nas listas operacionais do dashboard (cotações, pagamentos, viagens, clientes inativos). */
function DataTable({ columns, rows, emptyMessage = 'Nada por aqui no momento.' }) {
  if (rows.length === 0) {
    return <p className="data-table__empty">{emptyMessage}</p>
  }

  return (
    <div className="data-table__wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((col) => (
                <td key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default DataTable
