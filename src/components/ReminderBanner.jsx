import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { upcomingEvents } from '../lib/events.js'
import { deadlineInfo } from '../lib/format.js'

// Склонение «событие/события/событий».
function eventWord(n) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'событие'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'события'
  return 'событий'
}

// Заметный баннер вверху страницы: «Сегодня N событий, M просрочено». Раньше
// напоминание уходило только в Telegram и только если он настроен — без Telegram
// юрист не получал никакого сигнала. Этот баннер работает всегда и внутри
// приложения, а кнопка ведёт прямо к списку ближайших событий.
export default function ReminderBanner({ clients, onGoToAgenda }) {
  const items = upcomingEvents(clients)
  let overdue = 0
  let today = 0
  for (const it of items) {
    const sev = deadlineInfo(it.event.at).severity
    if (sev === 'overdue') overdue += 1
    else if (sev === 'today') today += 1
  }
  const total = overdue + today

  // Баннер можно закрыть. Показываем его снова только если ПОЯВЯТСЯ новые срочные
  // события (счётчик вырос) — но не когда пользователь сам закрыл событие и
  // счётчик уменьшился (иначе только что скрытый баннер всплывал бы обратно).
  const [dismissed, setDismissed] = useState(false)
  const prevTotalRef = useRef(total)
  useEffect(() => {
    if (total > prevTotalRef.current) setDismissed(false)
    prevTotalRef.current = total
  }, [total])

  if (total === 0 || dismissed) return null

  // Собираем человекочитаемую фразу из имеющихся частей.
  const parts = []
  if (today > 0) parts.push(`сегодня ${today} ${eventWord(today)}`)
  if (overdue > 0) parts.push(`просрочено ${overdue}`)
  const text = parts.join(', ')

  return (
    <div
      className={`reminder-banner ${overdue > 0 ? 'is-overdue' : ''}`}
      role="status"
    >
      <span className="reminder-banner__icon">
        <Icon name="alert" size={18} />
      </span>
      <span className="reminder-banner__text">
        Требуют внимания: {text}.
      </span>
      <button
        type="button"
        className="reminder-banner__action"
        onClick={onGoToAgenda}
      >
        К списку
        <Icon name="chevronRight" size={16} />
      </button>
      <button
        type="button"
        className="reminder-banner__close"
        onClick={() => setDismissed(true)}
        aria-label="Скрыть напоминание"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}
