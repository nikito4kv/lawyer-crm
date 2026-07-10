// Слой хранения данных. Сейчас это localStorage браузера, но весь доступ к данным
// изолирован здесь — если позже захотим переехать на Supabase/Firebase, менять
// придётся только этот файл, а не компоненты.

const CLIENTS_KEY = 'lawyercrm.clients.v1'
const SETTINGS_KEY = 'lawyercrm.settings.v1'

function safeParse(raw, fallback) {
  if (!raw) return fallback
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function loadClients() {
  const data = safeParse(localStorage.getItem(CLIENTS_KEY), [])
  return Array.isArray(data) ? data : []
}

export function saveClients(clients) {
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients))
}

export function loadSettings() {
  const data = safeParse(localStorage.getItem(SETTINGS_KEY), {})
  return {
    telegramEnabled: false,
    botToken: '',
    chatId: '',
    ...data,
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

// Генерация id без внешних зависимостей. crypto.randomUUID есть во всех современных
// браузерах, но подстрахуемся запасным вариантом на всякий случай.
export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36)
}
