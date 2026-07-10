// Статусы дел клиента. Ключ (key) хранится в данных, label показывается в интерфейсе,
// поэтому текст можно переименовать без миграции данных.
export const STATUSES = [
  { key: 'new', label: 'Новый', color: '#2563eb', bg: '#eff6ff' },
  { key: 'in_progress', label: 'В работе', color: '#b45309', bg: '#fffbeb' },
  { key: 'closed', label: 'Закрыт', color: '#15803d', bg: '#f0fdf4' },
]

export const DEFAULT_STATUS = 'new'

// Быстрый доступ к описанию статуса по ключу.
export const STATUS_BY_KEY = STATUSES.reduce((acc, s) => {
  acc[s.key] = s
  return acc
}, {})

export function statusLabel(key) {
  return STATUS_BY_KEY[key]?.label ?? key
}
