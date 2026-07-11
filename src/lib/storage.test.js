import { describe, it, expect } from 'vitest'
import {
  normalizeClient,
  normalizeStatuses,
  exportClientsJSON,
  exportClientsCSV,
  parseImport,
} from './storage.js'
import { DEFAULT_STATUSES } from './constants.js'
import { FEE_MAX } from './validation.js'

describe('normalizeClient', () => {
  it('дополняет старую запись новыми полями по умолчанию', () => {
    const c = normalizeClient({ id: '1', name: 'Иван', status: 'new' })
    expect(c).toMatchObject({
      id: '1',
      name: 'Иван',
      phone: '',
      email: '',
      category: '',
      caseNumber: '',
      court: '',
      fee: '',
      feePaid: false,
      events: [],
      notes: '',
    })
  })

  it('мигрирует старое одиночное событие (nextEventAt) в список events', () => {
    const c = normalizeClient({
      id: '1',
      name: 'Иван',
      nextEventAt: '2026-07-20',
      nextEventNote: 'Заседание',
    })
    expect(c.events).toHaveLength(1)
    expect(c.events[0]).toMatchObject({
      at: '2026-07-20',
      note: 'Заседание',
      done: false,
    })
    expect(c.events[0].id).toBeTruthy()
    // Старые поля больше не хранятся на клиенте.
    expect(c.nextEventAt).toBeUndefined()
  })

  it('нормализует уже существующий список событий и отсеивает без даты', () => {
    const c = normalizeClient({
      id: '1',
      name: 'Иван',
      events: [
        { id: 'a', at: '2026-07-20', note: 'Заседание', done: true },
        { at: '', note: 'без даты' },
        { at: '2026-07-10', note: 5 },
      ],
    })
    expect(c.events).toHaveLength(2)
    // Отсортированы по дате.
    expect(c.events[0].at).toBe('2026-07-10')
    expect(c.events[0].note).toBe('5')
    expect(c.events[1].done).toBe(true)
  })

  it('приводит нестроковые поля к строкам, а флаг — к булеву', () => {
    const c = normalizeClient({ id: 5, name: 123, feePaid: 1, status: null })
    expect(typeof c.name).toBe('string')
    expect(typeof c.id).toBe('string')
    expect(c.feePaid).toBe(true)
    expect(c.status).toBe('new') // пустой статус → значение по умолчанию
  })

  it('число-гонорар сохраняется, мусор → пустая строка', () => {
    expect(normalizeClient({ fee: 5000 }).fee).toBe(5000)
    expect(normalizeClient({ fee: 'abc' }).fee).toBe('')
    expect(normalizeClient({ fee: '' }).fee).toBe('')
  })

  it('гонорар из импорта нормализуется и ограничивается диапазоном', () => {
    expect(normalizeClient({ fee: '50 000' }).fee).toBe(50000) // пробелы
    expect(normalizeClient({ fee: -100 }).fee).toBe(0) // отрицательный → 0
    expect(normalizeClient({ fee: 2e12 }).fee).toBe(FEE_MAX) // сверх лимита → лимит
  })

  it('не-объект → null', () => {
    expect(normalizeClient(null)).toBeNull()
    expect(normalizeClient('строка')).toBeNull()
  })
})

describe('normalizeStatuses', () => {
  it('невалидный вход → стандартный набор', () => {
    expect(normalizeStatuses(null)).toEqual(DEFAULT_STATUSES)
    expect(normalizeStatuses([])).toEqual(DEFAULT_STATUSES)
    expect(normalizeStatuses([{ key: '' }])).toEqual(DEFAULT_STATUSES)
  })

  it('оставляет валидные статусы и убирает дубликаты ключей', () => {
    const out = normalizeStatuses([
      { key: 'a', label: 'А', color: '#111111' },
      { key: 'a', label: 'Дубль', color: '#222222' },
      { key: 'b', label: 'Б', color: '#333333' },
    ])
    expect(out).toHaveLength(2)
    expect(out.map((s) => s.key)).toEqual(['a', 'b'])
  })
})

describe('parseImport', () => {
  it('битый JSON → ошибка', () => {
    const res = parseImport('{не json')
    expect(res.ok).toBe(false)
  })

  it('формат { clients: [...] }', () => {
    const res = parseImport(JSON.stringify({ clients: [{ id: '1', name: 'A' }] }))
    expect(res.ok).toBe(true)
    expect(res.clients).toHaveLength(1)
    expect(res.clients[0].name).toBe('A')
  })

  it('голый массив клиентов тоже принимается', () => {
    const res = parseImport(JSON.stringify([{ id: '1', name: 'A' }]))
    expect(res.ok).toBe(true)
    expect(res.clients).toHaveLength(1)
  })

  it('нет списка клиентов → ошибка', () => {
    const res = parseImport(JSON.stringify({ foo: 'bar' }))
    expect(res.ok).toBe(false)
  })
})

describe('exportClientsJSON', () => {
  it('содержит версию и клиентов, корректно разбирается обратно', () => {
    const clients = [normalizeClient({ id: '1', name: 'Иван' })]
    const json = exportClientsJSON(clients)
    const parsed = JSON.parse(json)
    expect(parsed.version).toBeDefined()
    expect(parsed.clients).toHaveLength(1)
    expect(parsed.clients[0].name).toBe('Иван')
  })

  it('включает пользовательские статусы, и они переживают round-trip импорта', () => {
    const statuses = [{ key: 'consultation-ab12', label: 'Консультация', color: '#6366f1' }]
    const clients = [normalizeClient({ id: '1', name: 'Иван', status: 'consultation-ab12' })]
    const json = exportClientsJSON(clients, statuses)
    const res = parseImport(json)
    expect(res.ok).toBe(true)
    expect(res.statuses).toEqual(statuses)
    expect(res.clients[0].status).toBe('consultation-ab12')
  })
})

describe('exportClientsCSV', () => {
  const statusMap = { new: { label: 'Новый' } }

  it('первая строка — заголовки, есть BOM', () => {
    const csv = exportClientsCSV([], statusMap, {})
    expect(csv.charCodeAt(0)).toBe(0xfeff) // BOM
    expect(csv).toMatch(/Имя,Телефон/)
  })

  it('экранирует запятые и кавычки в значениях', () => {
    const clients = [normalizeClient({ id: '1', name: 'Иван, "ИП"', status: 'new' })]
    const csv = exportClientsCSV(clients, statusMap, {})
    expect(csv).toContain('"Иван, ""ИП"""')
    expect(csv).toContain('Новый')
  })
})
