import { DEFAULT_STATUSES } from '../lib/constants.js'
import { deadlineInfo } from '../lib/format.js'
import { nextEventAt } from '../lib/events.js'

// Верхний ряд карточек-счётчиков: всего клиентов, разбивка по каждому статусу и
// отдельная карточка «требуют внимания» (просроченные и сегодняшние события).
// Статусы приходят из настроек; по умолчанию — стандартный набор.
export default function StatCards({ clients, statuses = DEFAULT_STATUSES }) {
  const total = clients.length

  const countByStatus = statuses.map((s) => ({
    ...s,
    count: clients.filter((c) => c.status === s.key).length,
  }))

  // Сколько клиентов с просроченным или сегодняшним (ближайшим незакрытым) событием.
  const attention = clients.filter((c) => {
    const sev = deadlineInfo(nextEventAt(c)).severity
    return sev === 'overdue' || sev === 'today'
  }).length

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
          style={{ '--accent': s.color }}
        >
          <span className="stat-card__dot" />
          <span className="stat-card__label">{s.label}</span>
          <span className="stat-card__value">{s.count}</span>
        </div>
      ))}

      <div
        className={`stat-card stat-card--attention ${
          attention > 0 ? 'is-active' : ''
        }`}
      >
        <span className="stat-card__dot" />
        <span className="stat-card__label">Требуют внимания</span>
        <span className="stat-card__value">{attention}</span>
      </div>
    </div>
  )
}
