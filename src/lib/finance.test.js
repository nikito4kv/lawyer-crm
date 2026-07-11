import { describe, it, expect } from 'vitest'
import { summarizeFinances } from './finance.js'

describe('summarizeFinances', () => {
  it('пустой список → всё по нулям', () => {
    expect(summarizeFinances([])).toEqual({ total: 0, paid: 0, due: 0, count: 0 })
  })

  it('суммирует гонорары и делит на оплачено/в долгу', () => {
    const clients = [
      { fee: 50000, feePaid: true },
      { fee: 30000, feePaid: false },
      { fee: 20000, feePaid: false },
    ]
    expect(summarizeFinances(clients)).toEqual({
      total: 100000,
      paid: 50000,
      due: 50000,
      count: 3,
    })
  })

  it('игнорирует клиентов без указанного гонорара', () => {
    const clients = [
      { fee: '', feePaid: false },
      { fee: 40000, feePaid: true },
      { fee: null, feePaid: false },
    ]
    const r = summarizeFinances(clients)
    expect(r.count).toBe(1)
    expect(r.total).toBe(40000)
    expect(r.paid).toBe(40000)
    expect(r.due).toBe(0)
  })
})
