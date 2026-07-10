import { describe, it, expect } from 'vitest'
import {
  validateName,
  validatePhone,
  normalizePhone,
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
