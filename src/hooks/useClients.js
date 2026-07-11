import { useEffect, useRef, useState } from 'react'
import {
  loadClients,
  saveClients,
  newId,
  STORAGE_AVAILABLE,
} from '../lib/storage.js'
import { parseFee } from '../lib/validation.js'
import { normalizeEventList } from '../lib/events.js'

// Вся работа с коллекцией клиентов собрана в одном хуке: состояние, CRUD,
// сохранение в localStorage и удаление с возможностью отмены (undo). Раньше это
// жило прямо в App.jsx и мешалось с разметкой — теперь логику можно тестировать и
// переиспользовать отдельно, а App остаётся тонким.
//
// onSaveError вызывается, если запись в хранилище не удалась (например,
// переполнение) — App показывает пользователю уведомление.
export function useClients(onSaveError) {
  const [clients, setClients] = useState(() => loadClients())

  // Свежий список в ref — чтобы remove() мог синхронно снять «снимок» удаляемого
  // клиента для отмены (updater у setState выполняется асинхронно и вернуть из
  // него значение нельзя).
  const clientsRef = useRef(clients)
  clientsRef.current = clients

  // Держим свежий колбэк в ref, чтобы эффект сохранения не переподписывался.
  const onSaveErrorRef = useRef(onSaveError)
  useEffect(() => {
    onSaveErrorRef.current = onSaveError
  }, [onSaveError])

  // Любое изменение клиентов сохраняется. Первый рендер пропускаем: там данные
  // только что прочитаны из хранилища, повторно писать их незачем.
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    if (STORAGE_AVAILABLE && !saveClients(clients)) {
      onSaveErrorRef.current?.()
    }
  }, [clients])

  // Собирает нормализованную запись клиента из данных формы.
  function makeClient(data) {
    const now = new Date().toISOString()
    return {
      id: newId(),
      name: data.name?.trim() ?? '',
      phone: data.phone?.trim() ?? '',
      email: data.email?.trim() ?? '',
      status: data.status || 'new',
      category: data.category || '',
      caseNumber: data.caseNumber?.trim() ?? '',
      court: data.court?.trim() ?? '',
      fee: parseFee(data.fee),
      feePaid: Boolean(data.feePaid),
      // Форма отдаёт уже готовые события { id, at, note, done }; нормализуем на
      // всякий случай (обрезка заметок, отсев событий без даты, сортировка).
      events: normalizeEventList(data.events),
      notes: data.notes?.trim() ?? '',
      createdAt: now,
      updatedAt: now,
    }
  }

  function add(data) {
    const client = makeClient(data)
    setClients((prev) => [client, ...prev])
    return client
  }

  function update(id, data) {
    setClients((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              name: data.name?.trim() ?? c.name,
              phone: data.phone?.trim() ?? '',
              email: data.email?.trim() ?? '',
              status: data.status || c.status,
              category: data.category || '',
              caseNumber: data.caseNumber?.trim() ?? '',
              court: data.court?.trim() ?? '',
              fee: parseFee(data.fee),
              feePaid: Boolean(data.feePaid),
              events: normalizeEventList(data.events),
              notes: data.notes?.trim() ?? '',
              updatedAt: new Date().toISOString(),
            }
          : c,
      ),
    )
  }

  function changeStatus(id, status) {
    setClients((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status, updatedAt: new Date().toISOString() } : c,
      ),
    )
  }

  // Переключает галочку «сделано» у одного события клиента (из карточки или из
  // панели «Ближайшие события»), не открывая форму редактирования.
  function toggleEventDone(clientId, eventId) {
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? {
              ...c,
              events: (c.events || []).map((e) =>
                e.id === eventId ? { ...e, done: !e.done } : e,
              ),
              updatedAt: new Date().toISOString(),
            }
          : c,
      ),
    )
  }

  // Удаляет клиента и возвращает «снимок» { client, index } для возможной отмены.
  // Снимок берём синхронно из ref, а не из updater (тот выполняется позже).
  function remove(id) {
    const current = clientsRef.current
    const index = current.findIndex((c) => c.id === id)
    if (index === -1) return null
    const snapshot = { client: current[index], index }
    setClients((prev) => prev.filter((c) => c.id !== id))
    return snapshot
  }

  // Возвращает удалённого клиента на прежнее место (undo).
  function restore(snapshot) {
    if (!snapshot?.client) return
    setClients((prev) => {
      if (prev.some((c) => c.id === snapshot.client.id)) return prev
      const next = [...prev]
      const at = Math.min(Math.max(snapshot.index, 0), next.length)
      next.splice(at, 0, snapshot.client)
      return next
    })
  }

  // Полная замена списка (импорт резервной копии).
  function replaceAll(next) {
    setClients(Array.isArray(next) ? next : [])
  }

  return {
    clients,
    add,
    update,
    changeStatus,
    toggleEventDone,
    remove,
    restore,
    replaceAll,
  }
}
