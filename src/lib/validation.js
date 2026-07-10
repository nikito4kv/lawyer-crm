// Валидация полей формы клиента. Вынесена отдельно, чтобы правила были в одном
// месте и их можно было покрыть тестами независимо от UI.

export const NAME_MAX = 100
export const PHONE_MAX = 30

// Телефон: необязателен. Если заполнен — допускаем цифры, пробелы, скобки, дефис
// и ведущий «+». Требуем минимум 5 символов, чтобы отсечь явный мусор.
const PHONE_RE = /^[+\d][\d\s()-]{4,}$/

// Возвращает текст ошибки или null, если имя валидно.
export function validateName(name) {
  const trimmed = (name || '').trim()
  if (!trimmed) return 'Укажите имя клиента'
  if (trimmed.length > NAME_MAX) {
    return `Имя слишком длинное (максимум ${NAME_MAX} символов)`
  }
  return null
}

// Возвращает текст ошибки или null. Пустой телефон считается допустимым.
export function validatePhone(phone) {
  const trimmed = (phone || '').trim()
  if (!trimmed) return null
  if (trimmed.length > PHONE_MAX) {
    return `Телефон слишком длинный (максимум ${PHONE_MAX} символов)`
  }
  if (!PHONE_RE.test(trimmed)) {
    return 'Проверьте формат телефона (только цифры, пробелы, + ( ) -)'
  }
  return null
}

// Нормализация телефона для сравнения (поиск дубликатов): только цифры и «+».
export function normalizePhone(phone) {
  return (phone || '').replace(/[^\d+]/g, '')
}
