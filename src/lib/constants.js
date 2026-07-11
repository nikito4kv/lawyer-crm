// Справочники приложения: статусы дел и категории.
//
// Статус хранит только ключ (key) в данных клиента, а подпись (label) и цвет
// (color) можно менять без миграции данных. Фон бейджа НЕ храним — он выводится
// из color через color-mix прямо в CSS, поэтому статусы корректно выглядят и в
// светлой, и в тёмной теме, а пользователь при добавлении своего статуса
// выбирает всего один цвет.

export const DEFAULT_STATUSES = [
  { key: 'new', label: 'Новый', color: '#2563eb' },
  { key: 'in_progress', label: 'В работе', color: '#d97706' },
  { key: 'closed', label: 'Закрыт', color: '#16a34a' },
]

// Оставлено для обратной совместимости с тестами и кодом, который берёт статусы
// напрямую. Актуальный список статусов живёт в настройках (settings.statuses),
// а по умолчанию совпадает с этим.
export const STATUSES = DEFAULT_STATUSES

export const DEFAULT_STATUS = 'new'

// Категории дел — фиксированный список (в отличие от статусов). Пустая строка
// означает «категория не указана».
export const CATEGORIES = [
  { key: 'civil', label: 'Гражданское' },
  { key: 'criminal', label: 'Уголовное' },
  { key: 'family', label: 'Семейное' },
  { key: 'arbitration', label: 'Арбитражное' },
  { key: 'administrative', label: 'Административное' },
  { key: 'other', label: 'Другое' },
]

export const CATEGORY_BY_KEY = CATEGORIES.reduce((acc, c) => {
  acc[c.key] = c
  return acc
}, {})

export function categoryLabel(key) {
  return CATEGORY_BY_KEY[key]?.label ?? ''
}

// Собирает быструю карту «ключ → статус» из произвольного списка статусов
// (по умолчанию — из стандартных). Используется компонентами, которым передают
// актуальный список из настроек.
export function buildStatusMap(statuses = DEFAULT_STATUSES) {
  return statuses.reduce((acc, s) => {
    acc[s.key] = s
    return acc
  }, {})
}

// Карта по стандартным статусам — для кода/тестов, работающих без настроек.
export const STATUS_BY_KEY = buildStatusMap(DEFAULT_STATUSES)

// Подпись статуса по ключу. Принимает либо карту статусов, либо ничего
// (тогда берёт стандартную карту). Для неизвестного ключа возвращает сам ключ,
// чтобы удалённый статус всё равно как-то отображался.
export function statusLabel(keyOrMap, maybeKey) {
  // Вызов statusLabel('new') — по стандартной карте (обратная совместимость).
  if (typeof keyOrMap === 'string') {
    return STATUS_BY_KEY[keyOrMap]?.label ?? keyOrMap
  }
  // Вызов statusLabel(map, 'new') — по переданной карте.
  const map = keyOrMap || STATUS_BY_KEY
  return map[maybeKey]?.label ?? maybeKey
}

// Цвет статуса по ключу и карте. Для неизвестного — нейтральный серый.
export function statusColor(map, key) {
  return (map || STATUS_BY_KEY)[key]?.color ?? '#6b7280'
}
