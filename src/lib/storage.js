// Слой хранения данных. Сейчас это localStorage браузера, но весь доступ к данным
// изолирован здесь — если позже захотим переехать на Supabase/Firebase, менять
// придётся только этот файл, а не компоненты.
//
// Весь доступ к localStorage обёрнут в try/catch: в некоторых окружениях он может
// быть недоступен (браузер с заблокированными cookie, приватный режим, file://)
// или бросить QuotaExceededError при переполнении. В таких случаях приложение
// не должно падать — оно продолжает работать, просто без сохранения на диск.

const CLIENTS_KEY = 'lawyercrm.clients.v1'
const SETTINGS_KEY = 'lawyercrm.settings.v1'

// Проверяем доступность localStorage один раз: пробуем записать и удалить пробное
// значение. Если бросает исключение — хранилище недоступно.
function storageAvailable() {
  try {
    const testKey = '__lawyercrm_test__'
    localStorage.setItem(testKey, '1')
    localStorage.removeItem(testKey)
    return true
  } catch {
    return false
  }
}

export const STORAGE_AVAILABLE = storageAvailable()

function safeParse(raw, fallback) {
  if (!raw) return fallback
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

// Приводим запись клиента к безопасному виду: все поля — строки. Это защищает
// от повреждённых или вручную отредактированных данных в localStorage (иначе,
// например, нестроковое имя уронило бы поиск на c.name.toLowerCase()).
function normalizeClient(c) {
  if (!c || typeof c !== 'object') return null
  return {
    id: String(c.id || newId()),
    name: String(c.name || ''),
    phone: String(c.phone || ''),
    status: String(c.status || 'new'),
    createdAt: String(c.createdAt || ''),
  }
}

export function loadClients() {
  let raw = null
  try {
    raw = localStorage.getItem(CLIENTS_KEY)
  } catch {
    return []
  }
  const data = safeParse(raw, [])
  if (!Array.isArray(data)) return []
  return data.map(normalizeClient).filter(Boolean)
}

// Возвращает true при успешной записи, false — если сохранить не удалось
// (например, переполнение хранилища). Вызывающий код может показать уведомление.
export function saveClients(clients) {
  try {
    localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients))
    return true
  } catch {
    return false
  }
}

export function loadSettings() {
  let raw = null
  try {
    raw = localStorage.getItem(SETTINGS_KEY)
  } catch {
    raw = null
  }
  const data = safeParse(raw, {})
  const safe = data && typeof data === 'object' ? data : {}
  return {
    telegramEnabled: false,
    botToken: '',
    chatId: '',
    ...safe,
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}

// Генерация id без внешних зависимостей. crypto.randomUUID есть во всех современных
// браузерах, но подстрахуемся запасным вариантом на всякий случай (например, в
// insecure-контексте, где randomUUID недоступен).
export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36)
}
