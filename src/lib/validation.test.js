import { describe, it, expect } from 'vitest'
import {
  validateName,
  validatePhone,
  validateEmail,
  validateFee,
  parseFee,
  normalizePhone,
  toWhatsAppNumber,
  validateClient,
  hasErrors,
  NAME_MAX,
  PHONE_MAX,
} from './validation.js'

describe('validateName', () => {
  it('требует непустое имя', () => {
    expect(validateName('')).toBeTruthy()
    expect(validateName('   ')).toBeTruthy()
  })

  it('принимает нормальное имя', () => {
    expect(validateName('Иван Петров')).toBeNull()
  })

  it('отклоняет слишком длинное имя', () => {
    expect(validateName('a'.repeat(NAME_MAX + 1))).toBeTruthy()
    expect(validateName('a'.repeat(NAME_MAX))).toBeNull()
  })
})

describe('validatePhone', () => {
  it('разрешает пустой телефон (поле необязательное)', () => {
    expect(validatePhone('')).toBeNull()
    expect(validatePhone('   ')).toBeNull()
  })

  it('принимает корректные форматы', () => {
    expect(validatePhone('+7 999 123-45-67')).toBeNull()
    expect(validatePhone('84951234567')).toBeNull()
    expect(validatePhone('+7 (999) 123-45-67')).toBeNull()
  })

  it('отклоняет мусор и буквы', () => {
    expect(validatePhone('абвгд')).toBeTruthy()
    expect(validatePhone('12')).toBeTruthy()
  })

  it('отклоняет слишком длинный телефон', () => {
    expect(validatePhone('1'.repeat(PHONE_MAX + 1))).toBeTruthy()
  })
})

describe('normalizePhone', () => {
  it('оставляет только цифры и плюс', () => {
    expect(normalizePhone('+7 (999) 123-45-67')).toBe('+79991234567')
    expect(normalizePhone('8 495 123 45 67')).toBe('84951234567')
  })

  it('одинаковый результат для одного номера в разных форматах', () => {
    expect(normalizePhone('+7 999 123 45 67')).toBe(
      normalizePhone('+7(999)123-45-67'),
    )
  })
})

describe('toWhatsAppNumber', () => {
  it('ведущую 8 заменяет на 7 (11 цифр)', () => {
    expect(toWhatsAppNumber('8 (999) 123-45-67')).toBe('79991234567')
  })

  it('номер без кода страны (10 цифр) дополняет кодом 7', () => {
    expect(toWhatsAppNumber('999 123-45-67')).toBe('79991234567')
  })

  it('международный формат с +7 оставляет как есть', () => {
    expect(toWhatsAppNumber('+7 999 123-45-67')).toBe('79991234567')
  })

  it('пустой номер → пустая строка', () => {
    expect(toWhatsAppNumber('')).toBe('')
  })
})

describe('validateEmail', () => {
  it('пустой e-mail допустим', () => {
    expect(validateEmail('')).toBeNull()
    expect(validateEmail('  ')).toBeNull()
  })

  it('принимает корректный адрес', () => {
    expect(validateEmail('name@mail.ru')).toBeNull()
  })

  it('отклоняет мусор', () => {
    expect(validateEmail('не-почта')).toBeTruthy()
    expect(validateEmail('a@b')).toBeTruthy()
  })
})

describe('validateFee / parseFee', () => {
  it('пустой гонорар допустим', () => {
    expect(validateFee('')).toBeNull()
    expect(parseFee('')).toBe('')
  })

  it('принимает число, в т.ч. с пробелами и запятой', () => {
    expect(validateFee('50000')).toBeNull()
    expect(parseFee('50 000')).toBe(50000)
    expect(parseFee('1000,5')).toBe(1000.5)
  })

  it('отклоняет отрицательное и нечисловое', () => {
    expect(validateFee('-5')).toBeTruthy()
    expect(validateFee('abc')).toBeTruthy()
    expect(parseFee('abc')).toBe('')
  })
})

describe('validateClient / hasErrors', () => {
  it('корректный клиент — ошибок нет', () => {
    const errs = validateClient({
      name: 'Иван',
      phone: '+7 999 123-45-67',
      email: '',
      fee: '5000',
    })
    expect(hasErrors(errs)).toBe(false)
  })

  it('находит ошибку в любом поле', () => {
    const errs = validateClient({ name: '', phone: '', email: '', fee: '' })
    expect(hasErrors(errs)).toBe(true)
    expect(errs.name).toBeTruthy()
  })
})
