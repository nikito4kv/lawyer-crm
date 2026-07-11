import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ClientForm from './ClientForm.jsx'
import { DEFAULT_STATUSES } from '../lib/constants.js'

function setup(props = {}) {
  const onSubmit = vi.fn()
  const onCancel = vi.fn()
  render(
    <ClientForm
      statuses={DEFAULT_STATUSES}
      onSubmit={onSubmit}
      onCancel={onCancel}
      submitLabel="Добавить клиента"
      {...props}
    />,
  )
  return { onSubmit, onCancel }
}

describe('ClientForm', () => {
  it('не отправляет форму с пустым именем и показывает ошибку', () => {
    const { onSubmit } = setup()
    fireEvent.click(screen.getByRole('button', { name: /добавить клиента/i }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText(/укажите имя/i)).toBeInTheDocument()
  })

  it('отправляет корректные данные с выбранным статусом', () => {
    const { onSubmit } = setup()
    fireEvent.change(screen.getByLabelText(/имя клиента/i), {
      target: { value: 'Иван Петров' },
    })
    fireEvent.change(screen.getByLabelText(/^телефон/i), {
      target: { value: '+7 999 123-45-67' },
    })
    fireEvent.click(screen.getByRole('button', { name: /добавить клиента/i }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Иван Петров',
        phone: '+7 999 123-45-67',
        status: 'new',
      }),
    )
  })

  it('отклоняет некорректный телефон', () => {
    const { onSubmit } = setup()
    fireEvent.change(screen.getByLabelText(/имя клиента/i), {
      target: { value: 'Иван' },
    })
    fireEvent.change(screen.getByLabelText(/^телефон/i), {
      target: { value: 'абвгд' },
    })
    fireEvent.click(screen.getByRole('button', { name: /добавить клиента/i }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText(/формат телефона/i)).toBeInTheDocument()
  })

  it('отклоняет некорректный e-mail', () => {
    const { onSubmit } = setup()
    fireEvent.change(screen.getByLabelText(/имя клиента/i), {
      target: { value: 'Иван' },
    })
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: 'не-почта' },
    })
    fireEvent.click(screen.getByRole('button', { name: /добавить клиента/i }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText(/формат e-mail/i)).toBeInTheDocument()
  })

  it('предзаполняет поля в режиме редактирования', () => {
    setup({
      initial: {
        id: '1',
        name: 'Пётр Сидоров',
        phone: '',
        email: '',
        status: 'closed',
        category: '',
        caseNumber: '',
        court: '',
        fee: '',
        feePaid: false,
        nextEventAt: '',
        nextEventNote: '',
        notes: '',
      },
      submitLabel: 'Сохранить',
    })
    expect(screen.getByLabelText(/имя клиента/i)).toHaveValue('Пётр Сидоров')
    expect(screen.getByRole('button', { name: /сохранить/i })).toBeInTheDocument()
  })

  it('вызывает onCancel по кнопке «Отмена»', () => {
    const { onCancel } = setup()
    fireEvent.click(screen.getByRole('button', { name: /отмена/i }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
