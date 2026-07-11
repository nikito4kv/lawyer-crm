import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import './App.css'
import StatCards from './components/StatCards.jsx'
import FinanceSummary from './components/FinanceSummary.jsx'
import ReminderBanner from './components/ReminderBanner.jsx'
import AgendaPanel from './components/AgendaPanel.jsx'
import ClientTable from './components/ClientTable.jsx'
import ClientModal from './components/ClientModal.jsx'
import ClientView from './components/ClientView.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import ConfirmDialog from './components/ConfirmDialog.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import Toast from './components/Toast.jsx'
import Icon from './components/Icon.jsx'
import {
  buildStatusMap,
  statusLabel,
  CATEGORIES,
  CATEGORY_BY_KEY,
} from './lib/constants.js'
import {
  loadSettings,
  saveSettings,
  exportClientsJSON,
  exportClientsCSV,
  STORAGE_AVAILABLE,
} from './lib/storage.js'
import { normalizePhone } from './lib/validation.js'
import { deadlineInfo } from './lib/format.js'
import { nextEventAt } from './lib/events.js'
import {
  sendTelegramMessage,
  buildNewClientMessage,
  buildReminderMessage,
} from './lib/telegram.js'
import { useClients } from './hooks/useClients.js'

let toastCounter = 0

// Скачивание файла на клиенте: делаем Blob, кликаем по временной ссылке.
function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// Ключ дня по ЛОКАЛЬНОЙ дате (не UTC): используется и для имени файла экспорта,
// и для «раз в день» напоминания. Важно, чтобы совпадал с локальным расчётом
// дедлайнов в format.js, иначе около полуночи в не-UTC поясах напоминание
// срабатывало бы не тогда.
function todayKey() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// Разрешает тему ('system' → фактическая по системной настройке).
function resolveTheme(theme) {
  if (theme === 'system') {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }
  return theme
}

// Есть ли у клиента незакрытое событие в пределах недели (включая просроченные —
// они тоже требуют внимания на этой неделе). Используется быстрым фильтром.
function hasEventThisWeek(client) {
  const at = nextEventAt(client)
  if (!at) return false
  const days = deadlineInfo(at).days
  // days === null у непарсящейся даты — не считаем такое «событием на неделе»
  // (иначе null <= 7 в JS истинно и клиент попал бы в фильтр ошибочно).
  return days !== null && days <= 7
}

export default function App() {
  const [toasts, setToasts] = useState([])

  const pushToast = useCallback((text, type = 'info', action = null) => {
    const id = ++toastCounter
    setToasts((prev) => [...prev, { id, text, type, action }])
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const onSaveError = useCallback(() => {
    pushToast('Не удалось сохранить: хранилище переполнено', 'error')
  }, [pushToast])

  const {
    clients,
    add,
    update,
    changeStatus,
    toggleEventDone,
    remove,
    restore,
    replaceAll,
  } = useClients(onSaveError)

  const [settings, setSettings] = useState(() => loadSettings())
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all') // статус
  const [catFilter, setCatFilter] = useState('all') // категория дела
  const [unpaidOnly, setUnpaidOnly] = useState(false) // только с долгом по гонорару
  const [weekOnly, setWeekOnly] = useState(false) // только с событием на неделе
  const [sort, setSort] = useState({ key: 'createdAt', dir: 'desc' })

  // Модальные окна и диалоги.
  const [showClientModal, setShowClientModal] = useState(false)
  const [editingClient, setEditingClient] = useState(null)
  const [viewingId, setViewingId] = useState(null) // карточка просмотра (по id)
  const [isSettingsOpen, setSettingsOpen] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const [resolvedTheme, setResolvedTheme] = useState(() =>
    resolveTheme(settings.theme),
  )
  const warnedNoStorage = useRef(false)
  const reminderChecked = useRef(false)
  const agendaRef = useRef(null)

  const statusMap = useMemo(
    () => buildStatusMap(settings.statuses),
    [settings.statuses],
  )

  // Карточку просмотра держим по id, а сам объект берём из актуального списка —
  // так после отметки события «сделано» карточка сразу показывает свежие данные.
  const viewingClient = useMemo(
    () => (viewingId ? clients.find((c) => c.id === viewingId) ?? null : null),
    [viewingId, clients],
  )

  // Сколько клиентов у каждого статуса — для панели статусов в настройках.
  const statusCounts = useMemo(() => {
    const counts = {}
    for (const c of clients) counts[c.status] = (counts[c.status] || 0) + 1
    return counts
  }, [clients])

  // ---------- Тема ----------
  // Держим фактическую тему в состоянии, чтобы при смене системной темы (режим
  // «как в системе») перерисовались и интерфейс, и иконка переключателя.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const resolved = resolveTheme(settings.theme)
      document.documentElement.dataset.theme = resolved
      setResolvedTheme(resolved)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [settings.theme])

  // Если активный фильтр указывает на статус, которого больше нет (удалён в
  // настройках), сбрасываем фильтр — иначе список молча становится пустым.
  useEffect(() => {
    if (filter !== 'all' && !settings.statuses.some((s) => s.key === filter)) {
      setFilter('all')
    }
  }, [settings.statuses, filter])

  // ---------- Предупреждение об отсутствии хранилища ----------
  useEffect(() => {
    if (!STORAGE_AVAILABLE && !warnedNoStorage.current) {
      warnedNoStorage.current = true
      pushToast(
        'Хранилище браузера недоступно — данные не сохранятся после перезагрузки',
        'error',
      )
    }
  }, [pushToast])

  // ---------- Сохранение настроек ----------
  useEffect(() => {
    if (STORAGE_AVAILABLE) saveSettings(settings)
  }, [settings])

  // ---------- Напоминание о событиях при открытии приложения (Telegram) ----------
  useEffect(() => {
    if (reminderChecked.current) return
    reminderChecked.current = true
    if (!settings.telegramEnabled || !settings.reminderEnabled) return
    if (settings.lastReminderDate === todayKey()) return
    const due = clients.filter((c) => {
      const s = deadlineInfo(nextEventAt(c)).severity
      return s === 'overdue' || s === 'today'
    })
    if (!due.length) return
    sendTelegramMessage(settings, buildReminderMessage(due)).then((res) => {
      if (res.ok) {
        setSettings((s) => ({ ...s, lastReminderDate: todayKey() }))
        pushToast('Напоминание о событиях отправлено в Telegram', 'info')
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---------- Добавление / редактирование / просмотр ----------
  function openAdd() {
    setEditingClient(null)
    setShowClientModal(true)
  }

  function openEdit(client) {
    setEditingClient(client)
    setShowClientModal(true)
  }

  function openView(client) {
    setViewingId(client.id)
  }

  function doAdd(data) {
    const client = add(data)
    pushToast(`Клиент «${client.name}» добавлен`, 'success')
    if (settings.telegramEnabled) {
      sendTelegramMessage(
        settings,
        buildNewClientMessage(
          client,
          statusLabel(statusMap, client.status),
          CATEGORY_BY_KEY[client.category]?.label ?? '',
        ),
      ).then((res) => {
        if (res.ok) pushToast('Уведомление отправлено в Telegram', 'info')
        else if (!res.skipped) pushToast(`Telegram: ${res.error}`, 'error')
      })
    }
  }

  // Возвращает false, если сохранение отложено до подтверждения дубликата — тогда
  // форма НЕ закрывается, чтобы при отмене не потерять введённые правки. Иначе
  // сохраняет сразу и возвращает true (форма закрывается вызывающим кодом).
  function handleClientSubmit(data) {
    const target = editingClient
    const normPhone = normalizePhone(data.phone)
    if (normPhone) {
      // Защита от дубликатов по телефону — и при добавлении, и при
      // редактировании (исключая самого редактируемого клиента).
      const dup = clients.find(
        (c) => c.id !== target?.id && normalizePhone(c.phone) === normPhone,
      )
      if (dup) {
        setConfirm({
          title: 'Возможный дубликат',
          message: `Клиент с телефоном ${data.phone} уже есть («${dup.name}»). Всё равно ${
            target ? 'сохранить' : 'добавить'
          }?`,
          confirmLabel: target ? 'Сохранить' : 'Добавить',
          onConfirm: () => {
            submitClient(target, data)
            setShowClientModal(false)
          },
        })
        return false
      }
    }
    submitClient(target, data)
    return true
  }

  function submitClient(target, data) {
    if (target) {
      update(target.id, data)
      pushToast('Изменения сохранены', 'success')
    } else {
      doAdd(data)
    }
  }

  function handleDelete(client) {
    // Деструктивное действие — спрашиваем подтверждение через модальное окно.
    // После удаления даём ещё и возможность отменить (тост «Отменить»).
    setConfirm({
      title: 'Удалить клиента?',
      message: `Клиент «${client.name}» будет удалён из списка.`,
      confirmLabel: 'Удалить',
      danger: true,
      onConfirm: () => {
        const snapshot = remove(client.id)
        if (viewingId === client.id) setViewingId(null)
        pushToast(`Клиент «${client.name}» удалён`, 'info', {
          label: 'Отменить',
          onClick: () => {
            restore(snapshot)
            pushToast('Удаление отменено', 'success')
          },
        })
      },
    })
  }

  // ---------- Экспорт / импорт ----------
  function handleExportJSON() {
    downloadFile(
      `lawyer-crm-backup-${todayKey()}.json`,
      exportClientsJSON(clients, settings.statuses),
      'application/json',
    )
    pushToast('Резервная копия JSON скачана', 'success')
  }

  function handleExportCSV() {
    downloadFile(
      `lawyer-crm-${todayKey()}.csv`,
      exportClientsCSV(clients, statusMap, CATEGORY_BY_KEY),
      'text/csv;charset=utf-8',
    )
    pushToast('Файл CSV скачан', 'success')
  }

  function handleRequestImport(res) {
    if (!res.ok) {
      pushToast(res.error || 'Не удалось загрузить файл', 'error')
      return
    }
    // Закрываем настройки, чтобы диалог подтверждения не стоял поверх модалки.
    setSettingsOpen(false)
    setConfirm({
      title: 'Загрузить резервную копию?',
      message: `В файле ${res.clients.length} клиент(ов). Текущий список (${clients.length}) будет полностью заменён.`,
      confirmLabel: 'Заменить',
      danger: true,
      onConfirm: () => {
        replaceAll(res.clients)
        // Возвращаем и пользовательские статусы из копии, которых ещё нет,
        // иначе у импортированных клиентов «повисли» бы неизвестные статусы.
        if (res.statuses?.length) {
          setSettings((s) => {
            const known = new Set(s.statuses.map((x) => x.key))
            const extra = res.statuses.filter((x) => !known.has(x.key))
            return extra.length
              ? { ...s, statuses: [...s.statuses, ...extra] }
              : s
          })
        }
        pushToast('Данные загружены из файла', 'success')
      },
    })
  }

  // ---------- Сортировка ----------
  function onSort(key) {
    // Направление по умолчанию при первом клике: по возрастанию для имени,
    // статуса (по воронке) и события (ближайшее/просроченное — первым); по
    // убыванию для гонорара и даты добавления (большее/новее — первым).
    const ascFirst = key === 'name' || key === 'status' || key === 'nextEventAt'
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: ascFirst ? 'asc' : 'desc' },
    )
  }

  function goToAgenda() {
    agendaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // ---------- Видимые клиенты: поиск + фильтры + сортировка ----------
  const visibleClients = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = clients.filter((c) => {
      if (filter !== 'all' && c.status !== filter) return false
      if (catFilter !== 'all' && c.category !== catFilter) return false
      // «Не оплачено» = есть реальный долг: гонорар больше нуля и не отмечен
      // оплаченным. Гонорар 0 (pro bono) долгом не считаем.
      if (unpaidOnly && !(Number(c.fee) > 0 && !c.feePaid)) return false
      if (weekOnly && !hasEventThisWeek(c)) return false
      if (!q) return true
      // Поиск по имени, контактам, реквизитам дела, заметкам и описаниям событий.
      const eventText = (c.events || []).map((e) => e.note).join(' ')
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q) ||
        String(c.caseNumber || '').toLowerCase().includes(q) ||
        String(c.court || '').toLowerCase().includes(q) ||
        String(c.notes || '').toLowerCase().includes(q) ||
        eventText.toLowerCase().includes(q)
      )
    })

    const dir = sort.dir === 'asc' ? 1 : -1
    const cmp = (a, b) => {
      switch (sort.key) {
        case 'name':
          return a.name.localeCompare(b.name, 'ru') * dir
        case 'status': {
          // Сортируем по ПОРЯДКУ статуса в воронке (Новый → В работе → Закрыт),
          // а не по алфавиту подписи — иначе воронка перемешивается. Удалённый
          // /неизвестный статус уходит вниз.
          const order = settings.statuses
          const ai = order.findIndex((s) => s.key === a.status)
          const bi = order.findIndex((s) => s.key === b.status)
          const av = ai === -1 ? order.length : ai
          const bv = bi === -1 ? order.length : bi
          return (av - bv) * dir
        }
        case 'fee': {
          // Пустой гонорар всегда внизу, независимо от направления.
          const av = a.fee === '' ? null : Number(a.fee)
          const bv = b.fee === '' ? null : Number(b.fee)
          if (av === null && bv === null) return 0
          if (av === null) return 1
          if (bv === null) return -1
          return (av - bv) * dir
        }
        case 'nextEventAt': {
          // Клиенты без незакрытого события — всегда внизу.
          const ae = nextEventAt(a)
          const be = nextEventAt(b)
          if (!ae && !be) return 0
          if (!ae) return 1
          if (!be) return -1
          return ae.localeCompare(be) * dir
        }
        case 'createdAt':
        default:
          return String(a.createdAt).localeCompare(String(b.createdAt)) * dir
      }
    }
    return [...filtered].sort(cmp)
  }, [
    clients,
    query,
    filter,
    catFilter,
    unpaidOnly,
    weekOnly,
    sort,
    statusMap,
    settings.statuses,
  ])

  const isEmpty = clients.length === 0

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__brand">
          <span className="app-header__logo">
            <Icon name="scale" size={22} strokeWidth={1.6} />
          </span>
          <div>
            <h1 className="app-header__title">ЮрCRM</h1>
            <p className="app-header__subtitle">Учёт клиентов и статусов дел</p>
          </div>
        </div>
        <div className="app-header__actions">
          <ThemeToggle
            resolved={resolvedTheme}
            onToggle={() =>
              setSettings((s) => ({
                ...s,
                theme: resolvedTheme === 'dark' ? 'light' : 'dark',
              }))
            }
          />
          <button
            className="btn btn--ghost app-header__settings"
            onClick={() => setSettingsOpen(true)}
          >
            <Icon name="settings" size={18} />
            <span>Настройки</span>
            {settings.telegramEnabled && (
              <span className="badge-on" title="Telegram подключён" />
            )}
          </button>
        </div>
      </header>

      <main className="app-main">
        {!isEmpty && (
          <ReminderBanner clients={clients} onGoToAgenda={goToAgenda} />
        )}

        <StatCards clients={clients} statuses={settings.statuses} />

        <FinanceSummary clients={clients} />

        {!isEmpty && (
          <AgendaPanel
            ref={agendaRef}
            clients={clients}
            onOpenClient={openView}
            onToggleEvent={toggleEventDone}
          />
        )}

        <section className="panel">
          <div className="panel__toolbar">
            <h2 className="panel__title">
              Клиенты{' '}
              <span className="panel__count">({visibleClients.length})</span>
            </h2>
            <div className="toolbar__controls">
              <div className="search-wrap">
                <Icon name="search" size={16} className="search-icon" />
                <input
                  className="search-input"
                  type="search"
                  aria-label="Поиск клиентов"
                  placeholder="Поиск: имя, телефон, дело, суд, заметки…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <button className="btn btn--primary" onClick={openAdd}>
                <Icon name="plus" size={18} /> Добавить
              </button>
            </div>
          </div>

          {!isEmpty && (
            <>
              <div
                className="filter-group"
                role="group"
                aria-label="Фильтр по статусу"
              >
                <button
                  className={`filter-chip ${filter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setFilter('all')}
                  aria-pressed={filter === 'all'}
                >
                  Все
                </button>
                {settings.statuses.map((s) => (
                  <button
                    key={s.key}
                    className={`filter-chip ${filter === s.key ? 'is-active' : ''}`}
                    onClick={() => setFilter(s.key)}
                    aria-pressed={filter === s.key}
                    style={{ '--accent': s.color }}
                  >
                    <span className="filter-chip__dot" />
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="filter-row">
                <select
                  className="filter-select"
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  aria-label="Фильтр по категории дела"
                >
                  <option value="all">Все категории</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className={`filter-toggle ${unpaidOnly ? 'is-active' : ''}`}
                  onClick={() => setUnpaidOnly((v) => !v)}
                  aria-pressed={unpaidOnly}
                >
                  <Icon name="wallet" size={14} /> Не оплачено
                </button>
                <button
                  type="button"
                  className={`filter-toggle ${weekOnly ? 'is-active' : ''}`}
                  onClick={() => setWeekOnly((v) => !v)}
                  aria-pressed={weekOnly}
                >
                  <Icon name="calendar" size={14} /> Событие на неделе
                </button>
              </div>
            </>
          )}

          {isEmpty ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Icon name="scale" size={32} strokeWidth={1.4} />
              </div>
              <p className="empty-state__title">Клиентов пока нет</p>
              <p className="empty-state__text">
                Добавьте первого клиента — он появится в этой таблице.
              </p>
              <button className="btn btn--primary" onClick={openAdd}>
                <Icon name="plus" size={18} /> Добавить клиента
              </button>
            </div>
          ) : (
            <ClientTable
              clients={visibleClients}
              statuses={settings.statuses}
              statusMap={statusMap}
              sort={sort}
              onSort={onSort}
              onChangeStatus={changeStatus}
              onView={openView}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          )}
        </section>
      </main>

      <footer className="app-footer">
        <p className="app-footer__note">
          Данные хранятся локально в вашем браузере (localStorage).
        </p>
        <p className="app-footer__contacts">
          <a
            href="https://t.me/nikito4kv"
            target="_blank"
            rel="noopener noreferrer"
          >
            Telegram: @nikito4kv
          </a>
          <span className="app-footer__sep" aria-hidden="true">
            ·
          </span>
          <a
            href="https://github.com/nikito4kv"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub: github.com/nikito4kv
          </a>
          <span className="app-footer__sep" aria-hidden="true">
            ·
          </span>
          <a href="mailto:nikitalapa.job@gmail.com">
            nikitalapa.job@gmail.com
          </a>
        </p>
      </footer>

      {showClientModal && (
        <ClientModal
          initial={editingClient}
          statuses={settings.statuses}
          onSubmit={handleClientSubmit}
          onClose={() => setShowClientModal(false)}
        />
      )}

      {viewingClient && (
        <ClientView
          client={viewingClient}
          statusMap={statusMap}
          onClose={() => setViewingId(null)}
          onEdit={openEdit}
          onDelete={handleDelete}
          onToggleEvent={toggleEventDone}
          onToast={pushToast}
        />
      )}

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          clients={clients}
          statusCounts={statusCounts}
          onSave={setSettings}
          onClose={() => setSettingsOpen(false)}
          onExportJSON={handleExportJSON}
          onExportCSV={handleExportCSV}
          onRequestImport={handleRequestImport}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          danger={confirm.danger}
          onConfirm={() => {
            confirm.onConfirm()
            setConfirm(null)
          }}
          onCancel={() => setConfirm(null)}
        />
      )}

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
