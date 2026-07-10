import { useState } from 'react'
import { STATUSES, DEFAULT_STATUS } from '../lib/constants.js'

// Форма добавления нового клиента: имя, телефон, стартовый статус.
export default function ClientForm({ onAdd }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState(DEFAULT_STATUS)
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const trimmedName = name.trim()

    if (!trimmedName) {
      setError('Укажите имя клиента')
      return
    }

    onAdd({ name: trimmedName, phone: phone.trim(), status })

    // Сбрасываем форму, статус возвращаем к значению по умолчанию.
    setName('')
    setPhone('')
    setStatus(DEFAULT_STATUS)
    setError('')
  }

  return (
    <form className="client-form" onSubmit={handleSubmit}>
      <div className="client-form__row">
        <div className="field field--grow">
          <label className="field__label" htmlFor="cf-name">
            Имя клиента
          </label>
          <input
            id="cf-name"
            className="field__input"
            type="text"
            placeholder="Иван Петров"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (error) setError('')
            }}
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="cf-phone">
            Телефон
          </label>
          <input
            id="cf-phone"
            className="field__input"
            type="tel"
            placeholder="+7 999 123-45-67"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="cf-status">
            Статус дела
          </label>
          <select
            id="cf-status"
            className="field__input"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUSES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <button className="btn btn--primary client-form__submit" type="submit">
          + Добавить клиента
        </button>
      </div>

      {error && <p className="client-form__error">{error}</p>}
    </form>
  )
}
