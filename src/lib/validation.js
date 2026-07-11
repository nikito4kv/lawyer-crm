// Валидация полей формы клиента. Правила собраны в одном месте и покрыты тестами
// независимо от UI.

export const NAME_MAX = 100
export const PHONE_MAX = 30
export const EMAIL_MAX = 120
export const CASE_NUMBER_MAX = 60
export const COURT_MAX = 120
export const NOTES_MAX = 4000
export const EVENT_NOTE_MAX = 120
export const FEE_MAX = 1_000_000_000

// Телефон: необязателен. Если заполнен — допускаем цифры, пробелы, скобки, дефис
// и ведущий «+». Требуем минимум 5 символов, чтобы отсечь явный мусор.
const PHONE_RE = /^[+\d][\d\s()-]{4,}$/

// E-mail: простая, но практичная проверка (без попытки покрыть весь RFC).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

// E-mail необязателен. Если заполнен — проверяем формат и длину.
export function validateEmail(email) {
  const trimmed = (email || '').trim()
  if (!trimmed) return null
  if (trimmed.length > EMAIL_MAX) {
    return `E-mail слишком длинный (максимум ${EMAIL_MAX} символов)`
  }
  if (!EMAIL_RE.test(trimmed)) {
    return 'Проверьте формат e-mail (например, name@mail.ru)'
  }
  return null
}

// Гонорар необязателен. Если заполнен — должен быть неотрицательным числом.
export function validateFee(fee) {
  const raw = String(fee ?? '').trim()
  if (!raw) return null
  const num = Number(raw.replace(/\s/g, '').replace(',', '.'))
  if (Number.isNaN(num)) return 'Гонорар должен быть числом'
  if (num < 0) return 'Гонорар не может быть отрицательным'
  if (num > FEE_MAX) return 'Слишком большая сумма'
  return null
}

// Нормализация телефона для сравнения (поиск дубликатов): только цифры и «+».
export function normalizePhone(phone) {
  return (phone || '').replace(/[^\d+]/g, '')
}

// Приводит телефон к международному формату без «+» для ссылки WhatsApp
// (wa.me/79991234567). Российские номера часто вводят с ведущей «8» (8 999…)
// или вовсе без кода страны (10 цифр) — приводим их к коду 7. Иначе ссылка
// wa.me/8999… не откроет нужный контакт.
export function toWhatsAppNumber(phone) {
  const digits = (phone || '').replace(/\D/g, '')
  if (digits.length === 11 && digits[0] === '8') return '7' + digits.slice(1)
  if (digits.length === 10) return '7' + digits
  return digits
}

// Приводит введённый гонорар к числу или пустой строке (для хранения).
export function parseFee(fee) {
  const raw = String(fee ?? '').trim()
  if (!raw) return ''
  const num = Number(raw.replace(/\s/g, '').replace(',', '.'))
  return Number.isNaN(num) ? '' : num
}

// Валидирует всю форму клиента разом. Возвращает карту { поле: ошибка|null }.
// Пустая (все значения null) означает, что форма валидна.
export function validateClient({ name, phone, email, fee }) {
  return {
    name: validateName(name),
    phone: validatePhone(phone),
    email: validateEmail(email),
    fee: validateFee(fee),
  }
}

// true, если в карте ошибок есть хотя бы одна непустая.
export function hasErrors(errors) {
  return Object.values(errors).some(Boolean)
}
