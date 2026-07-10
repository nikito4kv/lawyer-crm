import { useState, useEffect, useMemo, useCallback } from 'react'
import './App.css'
import StatCards from './components/StatCards.jsx'
import ClientForm from './components/ClientForm.jsx'
import ClientTable from './components/ClientTable.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import Toast from './components/Toast.jsx'
import { STATUSES, statusLabel } from './lib/constants.js'
import {
  loadClients,
  saveClients,
  loadSettings,
  saveSettings,
  newId,
} from './lib/storage.js'
import { sendTelegramMessage, buildNewClientMessage } from './lib/telegram.js'

let toastCounter = 0

export default function App() {
  const [clients, setClients] = useState(() => loadClients())
  const [settings, setSettings] = useState(() => loadSettings())
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [isSettingsOpen, setSettingsOpen] = useState(false)
  const [toasts, setToasts] = useState([])

  // Любое изменение клиентов/настроек тут же сохраняется в localStorage.
  useEffect(() => {
    saveClients(clients)
  }, [clients])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const pushToast = useCallback((text, type = 'info') => {
    const id = ++toastCounter
    setToasts((prev) => [...prev, { id, text, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4500)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  function addClient({ name, phone, status }) {
    const client = {
      id: newId(),
      name,
      phone,
      status,
      createdAt: new Date().toISOString(),
    }
    setClients((prev) => [client, ...prev])
    pushToast(`Клиент «${name}» добавлен`, 'success')

    // Бонус: уведомление юристу в Telegram (если подключено в настройках).
    if (settings.telegramEnabled) {
      sendTelegramMessage(
        settings,
        buildNewClientMessage(client, statusLabel(status)),
      ).then((res) => {
        if (res.ok) {
          pushToast('Уведомление отправлено в Telegram', 'info')
        } else if (!res.skipped) {
          pushToast(`Telegram: ${res.error}`, 'error')
        }
      })
    }
  }

  function changeStatus(id, status) {
    setClients((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c)),
    )
  }

  function deleteClient(id) {
    const client = clients.find((c) => c.id === id)
    if (client && !window.confirm(`Удалить клиента «${client.name}»?`)) return
    setClients((prev) => prev.filter((c) => c.id !== id))
    pushToast('Клиент удалён', 'info')
  }

  // Фильтрация по строке поиска (имя/телефон) и по выбранному статусу.
  const visibleClients = useMemo(() => {
    const q = query.trim().toLowerCase()
    return clients.filter((c) => {
      if (filter !== 'all' && c.status !== filter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
      )
    })
  }, [clients, query, filter])

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__brand">
          <img src="/scales.svg" alt="" className="app-header__logo" />
          <div>
            <h1 className="app-header__title">ЮрCRM</h1>
            <p className="app-header__subtitle">
              Учёт клиентов и статусов дел
            </p>
          </div>
        </div>
        <button
          className="btn btn--ghost app-header__settings"
          onClick={() => setSettingsOpen(true)}
        >
          <span aria-hidden="true">⚙</span>
          <span>Уведомления</span>
          {settings.telegramEnabled && (
            <span className="badge-on" title="Telegram подключён" />
          )}
        </button>
      </header>

      <main className="app-main">
        <StatCards clients={clients} />

        <section className="panel">
          <h2 className="panel__title">Новый клиент</h2>
          <ClientForm onAdd={addClient} />
        </section>

        <section className="panel">
          <div className="panel__toolbar">
            <h2 className="panel__title">
              Клиенты{' '}
              <span className="panel__count">({visibleClients.length})</span>
            </h2>
            <div className="toolbar__controls">
              <input
                className="search-input"
                type="search"
                placeholder="Поиск по имени или телефону…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="filter-group">
                <button
                  className={`filter-chip ${filter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  Все
                </button>
                {STATUSES.map((s) => (
                  <button
                    key={s.key}
                    className={`filter-chip ${filter === s.key ? 'is-active' : ''}`}
                    onClick={() => setFilter(s.key)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <ClientTable
            clients={visibleClients}
            onChangeStatus={changeStatus}
            onDelete={deleteClient}
          />
        </section>
      </main>

      <footer className="app-footer">
        Данные хранятся локально в вашем браузере (localStorage).
      </footer>

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={setSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
