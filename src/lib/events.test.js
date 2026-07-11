import { describe, it, expect } from 'vitest'
import {
  normalizeEventList,
  nextEvent,
  nextEventAt,
  upcomingEvents,
  eventsFromRows,
  rowsFromEvents,
} from './events.js'

describe('normalizeEventList', () => {
  it('отсеивает события без даты и сортирует по дате', () => {
    const list = normalizeEventList([
      { id: 'b', at: '2026-07-20', note: 'Апелляция' },
      { at: '', note: 'без даты' },
      { id: 'a', at: '2026-07-10', note: 'Иск' },
    ])
    expect(list).toHaveLength(2)
    expect(list.map((e) => e.at)).toEqual(['2026-07-10', '2026-07-20'])
  })

  it('мигрирует legacy-событие, если списка нет', () => {
    const list = normalizeEventList(undefined, {
      at: '2026-07-15',
      note: 'Заседание',
    })
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ at: '2026-07-15', note: 'Заседание', done: false })
  })

  it('игнорирует legacy, если список событий уже есть', () => {
    const list = normalizeEventList([{ at: '2026-07-20', note: 'A' }], {
      at: '2026-07-15',
      note: 'B',
    })
    expect(list).toHaveLength(1)
    expect(list[0].note).toBe('A')
  })

  it('отсеивает события с некорректным форматом даты/времени', () => {
    const list = normalizeEventList([
      { at: 'скоро', note: 'мусор' }, // не дата
      { at: '2026-07-11T9:00', note: 'без ведущего нуля' }, // время не HH:mm
      { at: '2026-07-11', note: 'ок' },
      { at: '2026-07-11T09:00', note: 'ок со временем' },
    ])
    expect(list).toHaveLength(2)
    expect(list.map((e) => e.note)).toEqual(['ок', 'ок со временем'])
  })

  it('не мигрирует legacy с некорректной датой', () => {
    expect(normalizeEventList(undefined, { at: 'скоро', note: 'x' })).toHaveLength(0)
  })

  it('дедуплицирует одинаковые id событий', () => {
    const list = normalizeEventList([
      { id: 'x', at: '2026-07-10', note: 'A' },
      { id: 'x', at: '2026-07-20', note: 'B' },
    ])
    expect(list).toHaveLength(2)
    expect(list[0].id).not.toBe(list[1].id)
  })
})

describe('nextEvent / nextEventAt', () => {
  const client = {
    events: [
      { id: '1', at: '2026-07-20', note: 'Апелляция', done: false },
      { id: '2', at: '2026-07-10', note: 'Иск', done: true }, // закрыто — пропускаем
      { id: '3', at: '2026-07-15', note: 'Заседание', done: false },
    ],
  }

  it('возвращает ближайшее НЕзакрытое событие', () => {
    expect(nextEvent(client).id).toBe('3')
    expect(nextEventAt(client)).toBe('2026-07-15')
  })

  it('null/пусто, если незакрытых событий нет', () => {
    expect(nextEvent({ events: [{ at: '2026-07-10', done: true }] })).toBeNull()
    expect(nextEventAt({ events: [] })).toBe('')
    expect(nextEventAt({})).toBe('')
  })
})

describe('upcomingEvents', () => {
  it('собирает незакрытые события всех клиентов, отсортированные по дате', () => {
    const clients = [
      {
        id: 'c1',
        name: 'A',
        events: [
          { id: 'e1', at: '2026-07-20', done: false },
          { id: 'e2', at: '2026-07-05', done: true },
        ],
      },
      {
        id: 'c2',
        name: 'B',
        events: [{ id: 'e3', at: '2026-07-10', done: false }],
      },
    ]
    const up = upcomingEvents(clients)
    expect(up).toHaveLength(2)
    expect(up[0].event.id).toBe('e3') // 10-е раньше 20-го
    expect(up[0].client.id).toBe('c2')
    expect(up[1].event.id).toBe('e1')
  })
})

describe('eventsFromRows / rowsFromEvents', () => {
  it('строки редактора → события; строки без даты отбрасываются', () => {
    const events = eventsFromRows([
      { id: '1', date: '2026-07-20', time: '14:30', note: 'Заседание', done: false },
      { id: '2', date: '', time: '10:00', note: 'без даты', done: false },
      { id: '3', date: '2026-07-10', time: '', note: 'Иск', done: true },
    ])
    expect(events).toHaveLength(2)
    // Отсортированы по дате: иск (10-е) раньше заседания (20-е).
    expect(events[0]).toMatchObject({ at: '2026-07-10', note: 'Иск', done: true })
    expect(events[1].at).toBe('2026-07-20T14:30')
  })

  it('события → строки: at разбирается на дату и время', () => {
    const rows = rowsFromEvents([
      { id: '1', at: '2026-07-20T14:30', note: 'A', done: false },
      { id: '2', at: '2026-07-10', note: 'B', done: true },
    ])
    expect(rows[0]).toMatchObject({ date: '2026-07-20', time: '14:30' })
    expect(rows[1]).toMatchObject({ date: '2026-07-10', time: '' })
  })

  it('round-trip строки → события → строки сохраняет данные', () => {
    const rows = [
      { id: '1', date: '2026-07-20', time: '14:30', note: 'A', done: false },
    ]
    const back = rowsFromEvents(eventsFromRows(rows))
    expect(back[0]).toMatchObject({
      date: '2026-07-20',
      time: '14:30',
      note: 'A',
      done: false,
    })
  })
})
