import { useState } from 'react'
import { STATUSES, DEFAULT_STATUS } from '../lib/constants.js'
import {
  validateName,
  validatePhone,
  NAME_MAX,
  PHONE_MAX,
} from '../lib/validation.js'

// Форма добавления нового клиента: имя, телефон, стартовый статус.
export default function ClientForm({ onAdd }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState(DEFAULT_STATUS)
  const [errors, setErrors] = useState({ name: null, phone: null })

  function handleSubmit(e) {
    e.preventDefault()

    const nameError = validateName(name)
    const phoneError = validatePhone(phone)
    if (nameError || phoneError) {
      setErrors({ name: nameError, phone: phoneError })
      return
    }

    onAdd({ name: name.trim(), phone: phone.trim(), status })

    // Сбрасываем форму, статус возвращаем к значению по умолчанию.
    setName('')
    setPhone('')
    setStatus(DEFAULT_STATUS)
    setErrors({ name: null, phone: null })
  }

  return (
    <form className="client-form" onSubmit={handleSubmit} noValidate>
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
            maxLength={NAME_MAX}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'cf-name-error' : undefined}
            onChange={(e) => {
              setName(e.target.value)
              if (errors.name) setErrors((p) => ({ ...p, name: null }))
            }}
          />
          {errors.name && (
            <span id="cf-name-error" className="field__error" role="alert">
              {errors.name}
            </span>
          )}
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
            maxLength={PHONE_MAX}
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? 'cf-phone-error' : undefined}
            onChange={(e) => {
              setPhone(e.target.value)
              if (errors.phone) setErrors((p) => ({ ...p, phone: null }))
            }}
          />
          {errors.phone && (
            <span id="cf-phone-error" className="field__error" role="alert">
              {errors.phone}
            </span>
          )}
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
    </form>
  )
}
