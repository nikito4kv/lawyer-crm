// Работа со списком событий/задач дела. Раньше у клиента было одно поле
// nextEventAt (одна дата на всё дело), но реальное дело — цепочка: подать иск →
// заседание → апелляция. Теперь у клиента есть массив events:
//   [{ id, at, note, done }]
//   at   — 'ГГГГ-ММ-ДД' или 'ГГГГ-ММ-ДДTчч:мм' (время необязательно)
//   note — что за событие
//   done — закрыто (галочка «сделано»)
//
// Всё сравнение дат делаем лексикографически по строке at: ISO-подобные строки
// сравниваются корректно, а дата без времени ('2026-07-11') сортируется раньше
// той же даты со временем ('2026-07-11T09:00') — то есть трактуется как начало
// суток. Поэтому парсить в Date для сортировки не нужно.

import { EVENT_NOTE_MAX } from './validation.js'

// Допустимый формат даты события: 'ГГГГ-ММ-ДД' или 'ГГГГ-ММ-ДДTчч:мм' (время с
// ведущими нулями). Проверяем формат при нормализации, чтобы битые/вручную
// правленные копии не проносили «фантомные» события с непарсящейся датой (они
// потом рисуются как «—» и ломают лексикографическую сортировку/счётчики).
const AT_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/

// Генерация id события без внешних зависимостей (см. newId в storage.js).
export function newEventId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return 'ev-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36)
}

function str(v) {
  return v === null || v === undefined ? '' : String(v)
}

// Сравнение двух событий по дате/времени (для сортировки «ближайшее раньше»).
export function compareEvents(a, b) {
  const x = a?.at ?? ''
  const y = b?.at ?? ''
  if (x < y) return -1
  if (x > y) return 1
  return 0
}

// Приводит список событий к безопасному виду: id, строковый at (обязателен —
// событие без даты отбрасываем), обрезанная заметка (с лимитом длины), булев done.
// Если массива событий нет, но есть «старое» одиночное событие (legacy) — мигрируем
// его в один элемент. Так старые записи и резервные копии продолжают работать.
export function normalizeEventList(raw, legacy = null) {
  const list = []
  // Гарантируем уникальность id внутри одного клиента: дубликат (например, из
  // скопированной вручную записи) иначе заставил бы toggleEventDone/редактор
  // менять сразу два события и давал бы одинаковые React-ключи. Пустой или
  // повторяющийся id заменяем новым — как это делает normalizeStatuses для статусов.
  const seen = new Set()
  const push = (at, note, done, rawId) => {
    const trimmed = str(at).trim()
    if (!trimmed || !AT_RE.test(trimmed)) return
    let id = str(rawId)
    if (!id || seen.has(id)) id = newEventId()
    seen.add(id)
    list.push({
      id,
      at: trimmed,
      note: str(note).trim().slice(0, EVENT_NOTE_MAX),
      done: Boolean(done),
    })
  }

  if (Array.isArray(raw)) {
    for (const e of raw) {
      if (!e || typeof e !== 'object') continue
      push(e.at, e.note, e.done, e.id)
    }
  }
  // Миграция одиночного nextEventAt/nextEventNote — только если списка ещё нет.
  if (!list.length && legacy) {
    push(legacy.at, legacy.note, false, '')
  }
  return list.sort(compareEvents)
}

// Ближайшее НЕзакрытое событие клиента (или null). Именно оно показывается в
// таблице и в счётчиках — просроченные всплывают первыми, т.к. их дата меньше.
export function nextEvent(client) {
  const open = (client?.events || []).filter((e) => !e.done && e.at)
  if (!open.length) return null
  return open.reduce((best, e) => (compareEvents(e, best) < 0 ? e : best))
}

// Дата ближайшего незакрытого события ('' если событий нет) — для deadlineInfo,
// сортировки таблицы и старого кода, ожидавшего одну дату.
export function nextEventAt(client) {
  return nextEvent(client)?.at ?? ''
}

// Все незакрытые события всех клиентов одним списком, отсортированные по дате.
// Каждый элемент — { client, event }. Используется панелью «Ближайшие события».
export function upcomingEvents(clients) {
  const out = []
  for (const c of clients || []) {
    for (const e of c.events || []) {
      if (!e.done && e.at) out.push({ client: c, event: e })
    }
  }
  return out.sort((a, b) => compareEvents(a.event, b.event))
}

// ---------- Преобразование для редактора формы ----------
// В форме удобнее держать дату и время отдельными полями (<input type="date"> +
// <input type="time">), поэтому строку at разбираем на { date, time } и обратно.

// Пустая строка редактора события.
export function blankRow() {
  return { id: newEventId(), date: '', time: '', note: '', done: false }
}

// Событие { id, at, note, done } → строка редактора { id, date, time, note, done }.
export function rowFromEvent(e) {
  const at = str(e?.at)
  const [date, time = ''] = at.includes('T') ? at.split('T') : [at, '']
  return {
    id: str(e?.id) || newEventId(),
    date,
    time,
    note: str(e?.note),
    done: Boolean(e?.done),
  }
}

export function rowsFromEvents(events) {
  const rows = (events || []).map(rowFromEvent)
  return rows
}

// Собирает at из даты и времени. Без даты — событие невалидно (вернём '').
function combineAt(date, time) {
  const d = str(date).trim()
  if (!d) return ''
  const t = str(time).trim()
  return t ? `${d}T${t}` : d
}

// Строки редактора → массив событий { id, at, note, done }. Строки без даты
// отбрасываем (событие обязано иметь дату, чтобы попасть в повестку и таблицу).
export function eventsFromRows(rows) {
  if (!Array.isArray(rows)) return []
  return rows
    .map((r) => {
      const at = combineAt(r.date, r.time)
      if (!at) return null
      return {
        id: str(r.id) || newEventId(),
        at,
        note: str(r.note).trim().slice(0, EVENT_NOTE_MAX),
        done: Boolean(r.done),
      }
    })
    .filter(Boolean)
    .sort(compareEvents)
}
