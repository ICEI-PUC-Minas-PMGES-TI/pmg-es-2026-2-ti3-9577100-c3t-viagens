import './DataTable.css'

function EmptyIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 13.5 6 5.5h12l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5Z" />
      <path d="M3.5 13.5h5l1 2.5h5l1-2.5h5" />
    </svg>
  )
}

/**
 * Tabela genérica usada nas listas operacionais do dashboard (cotações, pagamentos, viagens, clientes inativos).
 * `emphasis` destaca a primeira coluna (nome do cliente) em negrito.
 */
function DataTable({ columns, rows, emptyMessage = 'Nada por aqui no momento.', emphasis = false }) {
  if (rows.length === 0) {
    return (
      <div className="data-table__empty">
        <span className="data-table__empty-icon">
          <EmptyIcon />
        </span>
        <p>{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="data-table__wrap">
      <table className={`data-table${emphasis ? ' data-table--emphasis' : ''}`}>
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