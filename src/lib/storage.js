// Слой хранения данных. Сейчас это localStorage браузера, но весь доступ к данным
// изолирован здесь — если позже захотим переехать на Supabase/Firebase/IndexedDB,
// менять придётся только этот файл, а не компоненты.
//
// Весь доступ к localStorage обёрнут в try/catch: в некоторых окружениях он может
// быть недоступен (браузер с заблокированными cookie, приватный режим, file://)
// или бросить QuotaExceededError при переполнении. В таких случаях приложение
// не должно падать — оно продолжает работать, просто без сохранения на диск.

import { DEFAULT_STATUSES, DEFAULT_STATUS } from './constants.js'
import { parseFee, FEE_MAX } from './validation.js'
import { normalizeEventList, nextEvent } from './events.js'

const CLIENTS_KEY = 'lawyercrm.clients.v1'
const SETTINGS_KEY = 'lawyercrm.settings.v1'
export const EXPORT_VERSION = 2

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

function str(v) {
  return v === null || v === undefined ? '' : String(v)
}

// Приводим запись клиента к безопасному виду: все текстовые поля — строки,
// флаги — булевы, гонорар — число или пустая строка. Это защищает от повреждённых
// или вручную отредактированных данных в localStorage/импорте (иначе, например,
// нестроковое имя уронило бы поиск на c.name.toLowerCase()). Старые записи без
// новых полей аккуратно дополняются значениями по умолчанию — миграция «на лету».
export function normalizeClient(c) {
  if (!c || typeof c !== 'object') return null
  // Гонорар нормализуем так же, как ввод в форме (пробелы/запятая), и ограничиваем
  // диапазоном [0, FEE_MAX], чтобы битые/подредактированные копии не проносили
  // отрицательные или запредельные суммы в обход валидации формы.
  let fee = parseFee(c.fee)
  if (fee !== '') fee = Math.min(Math.max(fee, 0), FEE_MAX)
  return {
    id: str(c.id) || newId(),
    name: str(c.name),
    phone: str(c.phone),
    email: str(c.email),
    status: str(c.status) || DEFAULT_STATUS,
    category: str(c.category),
    caseNumber: str(c.caseNumber),
    court: str(c.court),
    fee,
    feePaid: Boolean(c.feePaid),
    // Список событий дела. Старые записи с одиночным nextEventAt/nextEventNote
    // мигрируются в один элемент прямо здесь (миграция «на лету»).
    events: normalizeEventList(c.events, {
      at: c.nextEventAt,
      note: c.nextEventNote,
    }),
    notes: str(c.notes),
    createdAt: str(c.createdAt),
    updatedAt: str(c.updatedAt),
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

// Проверяет и чистит список пользовательских статусов. Каждый статус обязан иметь
// непустой ключ, подпись и цвет; дубликаты ключей отбрасываются. Если ничего
// валидного не осталось — возвращаем стандартный набор, чтобы приложение не
// осталось вовсе без статусов.
export function normalizeStatuses(arr) {
  if (!Array.isArray(arr)) return [...DEFAULT_STATUSES]
  const seen = new Set()
  const out = []
  for (const s of arr) {
    if (!s || typeof s !== 'object') continue
    const key = str(s.key).trim()
    const label = str(s.label).trim()
    const color = str(s.color).trim()
    if (!key || !label || !color || seen.has(key)) continue
    seen.add(key)
    out.push({ key, label, color })
  }
  return out.length ? out : [...DEFAULT_STATUSES]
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
    reminderEnabled: false,
    lastReminderDate: '',
    theme: 'system', // 'light' | 'dark' | 'system'
    ...safe,
    // Статусы нормализуем всегда, даже если пришли из хранилища.
    statuses: normalizeStatuses(safe.statuses),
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

// ---------- Экспорт / импорт ----------

// Резервная копия в JSON: версия, метка времени, список клиентов и определения
// пользовательских статусов (чтобы при восстановлении на другой машине у клиентов
// не «повисли» неизвестные статусы). Токен Telegram и прочие настройки СОЗНАТЕЛЬНО
// не выгружаем — файл может быть переслан, а токен это секрет.
export function exportClientsJSON(clients, statuses) {
  return JSON.stringify(
    {
      app: 'lawyer-crm',
      version: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      statuses: Array.isArray(statuses) ? statuses : undefined,
      clients,
    },
    null,
    2,
  )
}

function csvCell(value) {
  const s = str(value)
  // Экранируем по RFC 4180: оборачиваем в кавычки, если есть спецсимволы.
  if (/[",\n;]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"'
  }
  return s
}

// Экспорт в CSV для открытия в Excel/Таблицах. Человекочитаемые подписи статуса
// и категории. Импорт CSV не поддерживаем (JSON round-trip надёжнее) — CSV только
// для просмотра/печати. BOM в начале, чтобы Excel корректно понял кириллицу.
export function exportClientsCSV(clients, statusMap = {}, categoryMap = {}) {
  const headers = [
    'Имя',
    'Телефон',
    'E-mail',
    'Статус',
    'Категория',
    'Номер дела',
    'Суд',
    'Гонорар',
    'Оплачено',
    'Ближайшее событие',
    'Что за событие',
    'Все события',
    'Заметки',
    'Добавлен',
  ]
  const rows = clients.map((c) => {
    const next = nextEvent(c)
    // «Все события» — компактный список для просмотра в Excel: дата — заметка,
    // закрытые помечены галочкой.
    const allEvents = (c.events || [])
      .map((e) => {
        const mark = e.done ? '✓ ' : ''
        return `${mark}${e.at}${e.note ? ' — ' + e.note : ''}`
      })
      .join('; ')
    return [
      c.name,
      c.phone,
      c.email,
      statusMap[c.status]?.label ?? c.status,
      categoryMap[c.category]?.label ?? '',
      c.caseNumber,
      c.court,
      c.fee === '' ? '' : c.fee,
      c.feePaid ? 'да' : '',
      next?.at ?? '',
      next?.note ?? '',
      allEvents,
      c.notes,
      c.createdAt ? c.createdAt.slice(0, 10) : '',
    ]
      .map(csvCell)
      .join(',')
  })
  return '﻿' + [headers.map(csvCell).join(','), ...rows].join('\r\n')
}

// Разбор загруженного JSON-файла резервной копии. Возвращает
// { ok: true, clients } или { ok: false, error }. Принимает как формат
// { clients: [...] }, так и «голый» массив клиентов.
export function parseImport(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'Файл не является корректным JSON' }
  }
  const arr = Array.isArray(data) ? data : data?.clients
  if (!Array.isArray(arr)) {
    return { ok: false, error: 'В файле не найден список клиентов' }
  }
  const clients = arr.map(normalizeClient).filter(Boolean)
  // Пользовательские статусы из копии (если есть) — валидируем и отдаём отдельно,
  // чтобы вызывающий код мог доподнять ими свой список. Если статусов в файле нет,
  // не подставляем стандартные (вернём пустой массив).
  const statuses = Array.isArray(data?.statuses)
    ? normalizeStatuses(data.statuses)
    : []
  return { ok: true, clients, statuses }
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
