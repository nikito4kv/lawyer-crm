import { STATUSES } from '../lib/constants.js'

// Верхний ряд карточек-счётчиков: всего клиентов + разбивка по каждому статусу.
export default function StatCards({ clients }) {
  const total = clients.length

  const countByStatus = STATUSES.map((s) => ({
    ...s,
    count: clients.filter((c) => c.status === s.key).length,
  }))

  return (
    <div className="stat-cards">
      <div className="stat-card stat-card--total">
        <span className="stat-card__label">Всего клиентов</span>
        <span className="stat-card__value">{total}</span>
      </div>

      {countByStatus.map((s) => (
        <div
          key={s.key}
          className="stat-card"
          style={{ '--accent': s.color, '--accent-bg': s.bg }}
        >
          <span className="stat-card__dot" />
          <span className="stat-card__label">{s.label}</span>
          <span className="stat-card__value">{s.count}</span>
        </div>
      ))}
    </div>
  )
}
