import { categoryLabel } from '../lib/constants.js'
import { formatDate, formatMoney } from '../lib/format.js'
import { nextEvent } from '../lib/events.js'
import Icon from './Icon.jsx'
import DeadlineBadge from './DeadlineBadge.jsx'

// Заголовок-кнопка для сортировки по колонке. Показывает стрелку у активной.
function SortHeader({ label, colKey, sort, onSort, align }) {
  const active = sort.key === colKey
  return (
    <th
      className={align === 'right' ? 'is-right' : ''}
      aria-sort={
        active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'
      }
    >
      <button
        type="button"
        className={`th-sort ${active ? 'is-active' : ''}`}
        onClick={() => onSort(colKey)}
      >
        <span>{label}</span>
        {/* Иконку рендерим всегда (неактивную — бледной), чтобы ширина колонки
            не «прыгала» при переключении сортировки. */}
        <Icon
          name={active && sort.dir === 'asc' ? 'chevronUp' : 'chevronDown'}
          size={14}
          className={active ? '' : 'sort-ghost'}
        />
      </button>
    </th>
  )
}

// Таблица клиентов: сортировка по колонкам, бейдж ближайшего события с подсветкой
// срочности, инлайн-смена статуса, редактирование и удаление в строке.
export default function ClientTable({
  clients,
  statuses,
  statusMap,
  sort,
  onSort,
  onChangeStatus,
  onView,
  onEdit,
  onDelete,
}) {
  if (clients.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state__icon">
          <Icon name="search" size={30} />
        </div>
        <p className="empty-state__title">Клиентов не найдено</p>
        <p className="empty-state__text">
          Измените поиск или фильтр — либо добавьте нового клиента.
        </p>
      </div>
    )
  }

  return (
    <div className="table-wrap">
      <table className="client-table">
        <thead>
          <tr>
            <SortHeader label="Клиент" colKey="name" sort={sort} onSort={onSort} />
            <th>Телефон</th>
            <SortHeader label="Статус дела" colKey="status" sort={sort} onSort={onSort} />
            <SortHeader label="Событие" colKey="nextEventAt" sort={sort} onSort={onSort} />
            <SortHeader label="Гонорар" colKey="fee" sort={sort} onSort={onSort} align="right" />
            <SortHeader label="Добавлен" colKey="createdAt" sort={sort} onSort={onSort} />
            <th className="client-table__actions-col">Действия</th>
          </tr>
        </thead>
        <tbody>
          {clients.map((c) => {
            const status = statusMap[c.status]
            const next = nextEvent(c)
            const cat = categoryLabel(c.category)
            return (
              <tr key={c.id}>
                <td className="client-table__name">
                  <button
                    type="button"
                    className="client-table__name-btn"
                    onClick={() => onView(c)}
                    title="Открыть карточку клиента"
                  >
                    {c.name}
                  </button>
                  <span className="client-table__meta">
                    {cat && <span className="tag">{cat}</span>}
                    {c.caseNumber && (
                      <span className="client-table__case">{c.caseNumber}</span>
                    )}
                  </span>
                </td>

                <td className="client-table__phone">
                  {c.phone ? (
                    <a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}>{c.phone}</a>
                  ) : (
                    <span className="text-soft">—</span>
                  )}
                </td>

                <td>
                  <div
                    className="status-select"
                    style={{ '--accent': status?.color ?? '#6b7280' }}
                  >
                    <span className="status-select__dot" />
                    <select
                      value={c.status}
                      onChange={(e) => onChangeStatus(c.id, e.target.value)}
                      aria-label={`Статус клиента ${c.name}`}
                    >
                      {/* Если статус клиента был удалён из настроек — покажем его
                          как отдельный пункт, чтобы значение не «слетело». */}
                      {!status && <option value={c.status}>{c.status}</option>}
                      {statuses.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>

                <td className="client-table__event">
                  {next ? (
                    <div className="client-table__event-wrap">
                      <DeadlineBadge at={next.at} />
                      {next.note && (
                        <span className="client-table__event-note" title={next.note}>
                          {next.note}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-soft">—</span>
                  )}
                </td>

                <td className="is-right client-table__fee">
                  {c.fee === '' ? (
                    <span className="text-soft">—</span>
                  ) : (
                    <>
                      {formatMoney(c.fee)}
                      {c.feePaid && (
                        <span className="fee-paid" title="Оплачено">
                          <Icon name="check" size={13} />
                          <span className="sr-only">оплачено</span>
                        </span>
                      )}
                    </>
                  )}
                </td>

                <td className="text-soft client-table__date">
                  {formatDate(c.createdAt)}
                </td>

                <td className="client-table__actions-col">
                  <div className="row-actions">
                    <button
                      className="icon-btn"
                      onClick={() => onEdit(c)}
                      title="Редактировать"
                      aria-label={`Редактировать клиента ${c.name}`}
                    >
                      <Icon name="edit" size={16} />
                    </button>
                    <button
                      className="icon-btn icon-btn--danger"
                      onClick={() => onDelete(c)}
                      title="Удалить"
                      aria-label={`Удалить клиента ${c.name}`}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
