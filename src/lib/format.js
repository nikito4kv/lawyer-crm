// Форматирование дат, денег и вычисление «срочности» ближайшего события.
// Вынесено отдельно, чтобы логику дедлайнов можно было покрыть тестами без UI.

// Разбор даты. Строку вида «ГГГГ-ММ-ДД» (из <input type="date">) трактуем как
// локальную полночь, а не UTC — иначе в часовых поясах западнее UTC дата
// «уезжала» бы на день назад. Полные ISO-строки (с временем) парсим как есть.
function toDate(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(value)
}

// Дата в формате дд.мм.гггг. Для пустого/битого значения — тире.
export function formatDate(iso) {
  if (!iso) return '—'
  const d = toDate(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// Дата и время (для отметки «изменён»).
export function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Дата события с необязательным временем. Строку 'ГГГГ-ММ-ДД' показываем как
// дату, а 'ГГГГ-ММ-ДДTчч:мм' — как дату и время (у заседаний время важно).
export function formatEventWhen(at) {
  if (!at) return '—'
  if (typeof at === 'string' && at.includes('T')) return formatDateTime(at)
  return formatDate(at)
}

// Только время события ('чч:мм') или '' — для компактного бейджа рядом с датой.
export function formatEventTime(at) {
  if (typeof at !== 'string' || !at.includes('T')) return ''
  const d = new Date(at)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

// Сумма гонорара в рублях. Пустое/нечисловое значение → пустая строка.
export function formatMoney(value) {
  if (value === '' || value === null || value === undefined) return ''
  const num = Number(value)
  if (Number.isNaN(num)) return ''
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  }).format(num)
}

// Начало суток для корректного сравнения дат без учёта времени.
function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

// Информация о ближайшем событии по дате (дедлайн/заседание).
// Возвращает { severity, label, days }:
//   severity: 'overdue' | 'today' | 'soon' | 'upcoming' | 'none'
//   days:     сколько дней до события (отрицательное — просрочено), null если нет
// «soon» — сегодня…через 3 дня (кроме сегодня/завтра, у них свои подписи).
export function deadlineInfo(iso, now = new Date()) {
  if (!iso) return { severity: 'none', label: '', days: null }
  const target = toDate(iso)
  if (Number.isNaN(target.getTime())) {
    return { severity: 'none', label: '', days: null }
  }

  const days = Math.round((startOfDay(target) - startOfDay(now)) / 86400000)

  if (days < 0) {
    const n = Math.abs(days)
    return { severity: 'overdue', label: `Просрочено на ${n} дн.`, days }
  }
  if (days === 0) return { severity: 'today', label: 'Сегодня', days }
  if (days === 1) return { severity: 'soon', label: 'Завтра', days }
  if (days <= 3) return { severity: 'soon', label: `Через ${days} дн.`, days }
  return { severity: 'upcoming', label: formatDate(iso), days }
}
