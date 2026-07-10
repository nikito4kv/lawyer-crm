import { describe, it, expect } from 'vitest'
import { STATUSES, STATUS_BY_KEY, statusLabel, DEFAULT_STATUS } from './constants.js'

describe('constants', () => {
  it('содержит три статуса из задания', () => {
    expect(STATUSES.map((s) => s.key)).toEqual(['new', 'in_progress', 'closed'])
  })

  it('статус по умолчанию — «Новый»', () => {
    expect(DEFAULT_STATUS).toBe('new')
    expect(STATUS_BY_KEY[DEFAULT_STATUS].label).toBe('Новый')
  })

  it('statusLabel возвращает подпись по ключу', () => {
    expect(statusLabel('in_progress')).toBe('В работе')
    expect(statusLabel('closed')).toBe('Закрыт')
  })

  it('statusLabel возвращает сам ключ для неизвестного статуса', () => {
    expect(statusLabel('unknown')).toBe('unknown')
  })
})
