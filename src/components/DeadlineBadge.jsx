import { deadlineInfo, formatEventTime } from '../lib/format.js'
import Icon from './Icon.jsx'

// Бейдж срочности события: подсвечивает просроченные/сегодняшние красным, скорые —
// жёлтым, дальние — нейтрально. Если у события есть время, показываем его рядом.
// Используется в таблице, карточке клиента и панели «Ближайшие события».
export default function DeadlineBadge({ at, now, className = '' }) {
  const dl = deadlineInfo(at, now)
  if (dl.severity === 'none') {
    return <span className="text-soft">—</span>
  }
  const time = formatEventTime(at)
  return (
    <span className={`deadline deadline--${dl.severity} ${className}`.trim()}>
      <Icon name="calendar" size={13} />
      {dl.label}
      {time && <span className="deadline__time">{time}</span>}
    </span>
  )
}
