import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatCards from './StatCards.jsx'

describe('StatCards', () => {
  const clients = [
    { id: '1', name: 'A', phone: '', status: 'new', createdAt: '' },
    { id: '2', name: 'B', phone: '', status: 'new', createdAt: '' },
    { id: '3', name: 'C', phone: '', status: 'in_progress', createdAt: '' },
    { id: '4', name: 'D', phone: '', status: 'closed', createdAt: '' },
  ]

  it('показывает общее число клиентов', () => {
    render(<StatCards clients={clients} />)
    expect(screen.getByText('Всего клиентов').nextSibling).toHaveTextContent('4')
  })

  it('считает клиентов по каждому статусу', () => {
    render(<StatCards clients={clients} />)
    // «Новый» = 2, «В работе» = 1, «Закрыт» = 1
    expect(screen.getByText('Новый').parentElement).toHaveTextContent('2')
    expect(screen.getByText('В работе').parentElement).toHaveTextContent('1')
    expect(screen.getByText('Закрыт').parentElement).toHaveTextContent('1')
  })

  it('показывает нули для пустого списка', () => {
    render(<StatCards clients={[]} />)
    expect(screen.getByText('Всего клиентов').nextSibling).toHaveTextContent('0')
  })
})
