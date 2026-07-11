import { describe, it, expect } from 'vitest'
import {
  formatDate,
  formatMoney,
  deadlineInfo,
  formatEventWhen,
  formatEventTime,
} from './format.js'

describe('formatMoney', () => {
  it('пустое значение → пустая строка', () => {
    expect(formatMoney('')).toBe('')
    expect(formatMoney(null)).toBe('')
    expect(formatMoney(undefined)).toBe('')
  })

  it('нечисловое значение → пустая строка', () => {
    expect(formatMoney('abc')).toBe('')
  })

  it('число форматируется с рублём', () => {
    const out = formatMoney(50000)
    expect(out).toMatch(/50/)
    expect(out).toMatch(/₽/)
  })
})

describe('formatDate', () => {
  it('пустое/битое значение → тире', () => {
    expect(formatDate('')).toBe('—')
    expect(formatDate('не дата')).toBe('—')
  })

  it('дата-только не «уезжает» на день (локальный разбор)', () => {
    expect(formatDate('2026-07-10')).toBe('10.07.2026')
  })
})

describe('formatEventWhen / formatEventTime', () => {
  it('дата без времени показывается как дата', () => {
    expect(formatEventWhen('2026-07-10')).toBe('10.07.2026')
    expect(formatEventTime('2026-07-10')).toBe('')
  })

  it('дата со временем включает время', () => {
    expect(formatEventWhen('2026-07-10T14:30')).toMatch(/10\.07\.2026/)
    expect(formatEventWhen('2026-07-10T14:30')).toMatch(/14:30/)
    expect(formatEventTime('2026-07-10T14:30')).toBe('14:30')
  })

  it('пустое значение → тире / пустая строка', () => {
    expect(formatEventWhen('')).toBe('—')
    expect(formatEventTime('')).toBe('')
  })
})

describe('deadlineInfo', () => {
  const now = new Date(2026, 6, 11, 12, 0, 0) // 11 июля 2026, полдень

  it('нет даты → severity none', () => {
    expect(deadlineInfo('', now).severity).toBe('none')
  })

  it('вчера → overdue', () => {
    const r = deadlineInfo('2026-07-10', now)
    expect(r.severity).toBe('overdue')
    expect(r.days).toBe(-1)
    expect(r.label).toMatch(/просрочено/i)
  })

  it('сегодня → today', () => {
    const r = deadlineInfo('2026-07-11', now)
    expect(r.severity).toBe('today')
    expect(r.label).toBe('Сегодня')
  })

  it('завтра → soon', () => {
    const r = deadlineInfo('2026-07-12', now)
    expect(r.severity).toBe('soon')
    expect(r.label).toBe('Завтра')
  })

  it('через 2 дня → soon', () => {
    const r = deadlineInfo('2026-07-13', now)
    expect(r.severity).toBe('soon')
    expect(r.days).toBe(2)
  })

  it('далёкая дата → upcoming', () => {
    const r = deadlineInfo('2026-08-01', now)
    expect(r.severity).toBe('upcoming')
  })
})
