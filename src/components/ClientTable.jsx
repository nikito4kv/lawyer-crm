import { STATUSES, STATUS_BY_KEY } from '../lib/constants.js'

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// Таблица клиентов. Статус меняется прямо в строке через выпадающий список,
// оформленный в цвет текущего статуса.
export default function ClientTable({ clients, onChangeStatus, onDelete }) {
  if (clients.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state__icon">📭</div>
        <p className="empty-state__title">Клиентов пока нет</p>
        <p className="empty-state__text">
          Добавьте первого клиента через форму выше — он появится здесь.
        </p>
      </div>
    )
  }

  return (
    <div className="table-wrap">
      <table className="client-table">
        <thead>
          <tr>
            <th>Клиент</th>
            <th>Телефон</th>
            <th>Статус дела</th>
            <th>Добавлен</th>
            <th className="client-table__actions-col">Действия</th>
          </tr>
        </thead>
        <tbody>
          {clients.map((c) => {
            const status = STATUS_BY_KEY[c.status]
            return (
              <tr key={c.id}>
                <td className="client-table__name">{c.name}</td>
                <td className="client-table__phone">
                  {c.phone ? (
                    <a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}>
                      {c.phone}
                    </a>
                  ) : (
                    <span className="text-soft">—</span>
                  )}
                </td>
                <td>
                  <div
                    className="status-select"
                    style={{
                      '--accent': status?.color ?? '#6b7280',
                      '--accent-bg': status?.bg ?? '#f3f4f6',
                    }}
                  >
                    <span className="status-select__dot" />
                    <select
                      value={c.status}
                      onChange={(e) => onChangeStatus(c.id, e.target.value)}
                      aria-label={`Статус клиента ${c.name}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
                <td className="text-soft">{formatDate(c.createdAt)}</td>
                <td className="client-table__actions-col">
                  <button
                    className="btn btn--ghost-danger"
                    onClick={() => onDelete(c.id)}
                    title="Удалить клиента"
                  >
                    Удалить
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
