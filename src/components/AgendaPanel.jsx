import { forwardRef } from 'react'
import Icon from './Icon.jsx'
import DeadlineBadge from './DeadlineBadge.jsx'
import { upcomingEvents } from '../lib/events.js'
import { deadlineInfo } from '../lib/format.js'
import { categoryLabel } from '../lib/constants.js'

// Раскладывает предстоящие события по группам срочности. Просроченные и
// сегодняшние — сверху: именно на них смотрят утром в первую очередь.
const GROUPS = [
  { key: 'overdue', title: 'Просрочено', test: (d) => d < 0 },
  { key: 'today', title: 'Сегодня', test: (d) => d === 0 },
  { key: 'week', title: 'Эта неделя', test: (d) => d >= 1 && d <= 7 },
  { key: 'later', title: 'Позже', test: (d) => d > 7 },
]

// Панель «Ближайшие события» — мини-повестка по всем клиентам сразу. Отвечает на
// главный утренний вопрос юриста: «что у меня на этой неделе». Собирает все
// незакрытые события всех дел, сортирует по дате и группирует по срочности.
// Клик по клиенту открывает его карточку; галочка закрывает событие на месте.
const AgendaPanel = forwardRef(function AgendaPanel(
  { clients, onOpenClient, onToggleEvent },
  ref,
) {
  const items = upcomingEvents(clients)

  // Раскидываем по группам, попутно считая дни до события.
  const grouped = GROUPS.map((g) => ({
    ...g,
    items: items.filter((it) => g.test(deadlineInfo(it.event.at).days)),
  })).filter((g) => g.items.length > 0)

  return (
    <section className="panel agenda" ref={ref} aria-label="Ближайшие события">
      <div className="panel__toolbar agenda__toolbar">
        <h2 className="panel__title">
          <Icon name="calendar" size={18} className="agenda__title-icon" />{' '}
          Ближайшие события{' '}
          <span className="panel__count">({items.length})</span>
        </h2>
      </div>

      {items.length === 0 ? (
        <p className="agenda__empty text-soft">
          На ближайшее время незакрытых событий нет.
        </p>
      ) : (
        <div className="agenda__groups">
          {grouped.map((g) => (
            <div key={g.key} className={`agenda__group agenda__group--${g.key}`}>
              <h3 className="agenda__group-title">
                {g.title}
                <span className="agenda__group-count">{g.items.length}</span>
              </h3>
              <ul className="agenda__list">
                {g.items.map(({ client, event }) => {
                  const cat = categoryLabel(client.category)
                  return (
                    <li key={`${client.id}:${event.id}`} className="agenda__item">
                      <label className="agenda__check" title="Отметить «сделано»">
                        <input
                          type="checkbox"
                          checked={false}
                          onChange={() => onToggleEvent(client.id, event.id)}
                        />
                        <span className="sr-only">
                          Закрыть событие «{event.note || 'событие'}»
                        </span>
                      </label>
                      <div className="agenda__body">
                        <div className="agenda__line">
                          <button
                            type="button"
                            className="agenda__client"
                            onClick={() => onOpenClient(client)}
                          >
                            {client.name}
                          </button>
                          <DeadlineBadge at={event.at} />
                        </div>
                        <div className="agenda__meta">
                          {event.note && (
                            <span className="agenda__note">{event.note}</span>
                          )}
                          {cat && <span className="tag">{cat}</span>}
                          {client.caseNumber && (
                            <span className="agenda__case">
                              № {client.caseNumber}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-btn agenda__open"
                        onClick={() => onOpenClient(client)}
                        aria-label={`Открыть карточку клиента ${client.name}`}
                        title="Открыть карточку"
                      >
                        <Icon name="chevronRight" size={18} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  )
})

export default AgendaPanel
