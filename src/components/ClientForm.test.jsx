import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ClientForm from './ClientForm.jsx'

function setup() {
  const onAdd = vi.fn()
  render(<ClientForm onAdd={onAdd} />)
  return { onAdd }
}

describe('ClientForm', () => {
  it('не добавляет клиента с пустым именем и показывает ошибку', () => {
    const { onAdd } = setup()
    fireEvent.click(screen.getByRole('button', { name: /добавить/i }))
    expect(onAdd).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/укажите имя/i)
  })

  it('добавляет клиента с корректными данными и обрезает пробелы', () => {
    const { onAdd } = setup()
    fireEvent.change(screen.getByLabelText(/имя клиента/i), {
      target: { value: '  Иван Петров  ' },
    })
    fireEvent.change(screen.getByLabelText(/телефон/i), {
      target: { value: '+7 999 123-45-67' },
    })
    fireEvent.click(screen.getByRole('button', { name: /добавить/i }))

    expect(onAdd).toHaveBeenCalledTimes(1)
    expect(onAdd).toHaveBeenCalledWith({
      name: 'Иван Петров',
      phone: '+7 999 123-45-67',
      status: 'new',
    })
  })

  it('отклоняет некорректный телефон', () => {
    const { onAdd } = setup()
    fireEvent.change(screen.getByLabelText(/имя клиента/i), {
      target: { value: 'Иван' },
    })
    fireEvent.change(screen.getByLabelText(/телефон/i), {
      target: { value: 'абвгд' },
    })
    fireEvent.click(screen.getByRole('button', { name: /добавить/i }))

    expect(onAdd).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/формат телефона/i)
  })
})
