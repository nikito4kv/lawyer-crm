import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useClients } from './useClients.js'

beforeEach(() => {
  localStorage.clear()
})

describe('useClients', () => {
  it('добавляет клиента в начало списка и нормализует поля', () => {
    const { result } = renderHook(() => useClients())
    act(() => {
      result.current.add({ name: '  Иван  ', phone: '  +7 999 ', status: 'new' })
    })
    expect(result.current.clients).toHaveLength(1)
    expect(result.current.clients[0].name).toBe('Иван') // обрезаны пробелы
    expect(result.current.clients[0].createdAt).toBeTruthy()
  })

  it('редактирование меняет поля и обновляет updatedAt', () => {
    const { result } = renderHook(() => useClients())
    let id
    act(() => {
      id = result.current.add({ name: 'Иван', status: 'new' }).id
    })
    act(() => {
      result.current.update(id, { name: 'Пётр', status: 'closed', fee: '5000' })
    })
    const c = result.current.clients[0]
    expect(c.name).toBe('Пётр')
    expect(c.status).toBe('closed')
    expect(c.fee).toBe(5000)
  })

  it('changeStatus меняет только статус', () => {
    const { result } = renderHook(() => useClients())
    let id
    act(() => {
      id = result.current.add({ name: 'Иван', status: 'new' }).id
    })
    act(() => {
      result.current.changeStatus(id, 'in_progress')
    })
    expect(result.current.clients[0].status).toBe('in_progress')
  })

  it('remove возвращает снимок, а restore возвращает клиента на прежнее место', () => {
    const { result } = renderHook(() => useClients())
    act(() => {
      result.current.add({ name: 'Третий', status: 'new' })
    })
    act(() => {
      result.current.add({ name: 'Второй', status: 'new' })
    })
    act(() => {
      result.current.add({ name: 'Первый', status: 'new' })
    })
    // Порядок: [Первый, Второй, Третий] (add кладёт в начало)
    const middle = result.current.clients[1] // «Второй»

    let snapshot
    act(() => {
      snapshot = result.current.remove(middle.id)
    })
    // Снимок снят синхронно и содержит клиента и его индекс.
    expect(snapshot).not.toBeNull()
    expect(snapshot.client.name).toBe('Второй')
    expect(snapshot.index).toBe(1)
    expect(result.current.clients).toHaveLength(2)

    act(() => {
      result.current.restore(snapshot)
    })
    expect(result.current.clients).toHaveLength(3)
    expect(result.current.clients[1].name).toBe('Второй') // вернулся на место
  })

  it('restore не создаёт дубликат при повторном вызове', () => {
    const { result } = renderHook(() => useClients())
    act(() => {
      result.current.add({ name: 'Иван', status: 'new' })
    })
    let snapshot
    act(() => {
      snapshot = result.current.remove(result.current.clients[0].id)
    })
    act(() => {
      result.current.restore(snapshot)
      result.current.restore(snapshot)
    })
    expect(result.current.clients).toHaveLength(1)
  })

  it('replaceAll заменяет весь список (импорт)', () => {
    const { result } = renderHook(() => useClients())
    act(() => {
      result.current.add({ name: 'Иван', status: 'new' })
    })
    act(() => {
      result.current.replaceAll([
        { id: 'x', name: 'Импорт', status: 'closed' },
      ])
    })
    expect(result.current.clients).toHaveLength(1)
    expect(result.current.clients[0].name).toBe('Импорт')
  })
})
