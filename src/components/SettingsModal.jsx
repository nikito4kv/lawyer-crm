import { useRef, useState } from 'react'
import Modal from './Modal.jsx'
import Icon from './Icon.jsx'
import { sendTelegramMessage, buildTestMessage } from '../lib/telegram.js'
import { parseImport } from '../lib/storage.js'

const TABS = [
  { key: 'appearance', label: 'Внешний вид' },
  { key: 'data', label: 'Данные' },
  { key: 'statuses', label: 'Статусы' },
  { key: 'telegram', label: 'Telegram' },
]

// Ключ статуса из подписи: латиница/цифры, остальное — дефис. Плюс суффикс,
// чтобы избежать коллизий и пустых ключей у кириллических подписей.
function slugify(label) {
  const base = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  return (base || 'status') + '-' + Math.random().toString(36).slice(2, 6)
}

// Настройки приложения. Черновик (form) правится локально и применяется по
// «Сохранить». Экспорт/импорт — отдельные действия над реальными данными и
// срабатывают сразу, независимо от черновика.
export default function SettingsModal({
  settings,
  clients,
  statusCounts,
  onSave,
  onClose,
  onExportJSON,
  onExportCSV,
  onRequestImport,
}) {
  const [form, setForm] = useState(settings)
  const [tab, setTab] = useState('appearance')
  const [testState, setTestState] = useState({ status: 'idle', message: '' })
  const [newStatus, setNewStatus] = useState({ label: '', color: '#6366f1' })
  const fileInputRef = useRef(null)
  const tabRefs = useRef({})

  // Навигация по вкладками стрелками (шаблон ARIA tabs): ←/→ и Home/End.
  function onTabKeyDown(e) {
    const idx = TABS.findIndex((t) => t.key === tab)
    let next = null
    if (e.key === 'ArrowRight') next = (idx + 1) % TABS.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = TABS.length - 1
    if (next === null) return
    e.preventDefault()
    const key = TABS[next].key
    setTab(key)
    tabRefs.current[key]?.focus()
  }

  function update(patch) {
    setForm((prev) => ({ ...prev, ...patch }))
    setTestState({ status: 'idle', message: '' })
  }

  async function handleTest() {
    setTestState({ status: 'loading', message: 'Отправляем…' })
    const res = await sendTelegramMessage(
      { ...form, telegramEnabled: true },
      buildTestMessage(),
    )
    if (res.ok) {
      setTestState({
        status: 'ok',
        message: 'Сообщение отправлено! Проверьте Telegram.',
      })
    } else {
      setTestState({ status: 'error', message: res.error || 'Не удалось отправить' })
    }
  }

  function handleForget() {
    update({ telegramEnabled: false, botToken: '', chatId: '' })
  }

  // --- Статусы ---
  function addStatus() {
    const label = newStatus.label.trim()
    if (!label) return
    update({
      statuses: [
        ...form.statuses,
        { key: slugify(label), label, color: newStatus.color },
      ],
    })
    setNewStatus({ label: '', color: '#6366f1' })
  }

  function editStatus(key, patch) {
    update({
      statuses: form.statuses.map((s) => (s.key === key ? { ...s, ...patch } : s)),
    })
  }

  function removeStatus(key) {
    update({ statuses: form.statuses.filter((s) => s.key !== key) })
  }

  // --- Импорт ---
  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const res = parseImport(String(reader.result))
      onRequestImport(res)
    }
    reader.onerror = () =>
      onRequestImport({ ok: false, error: 'Не удалось прочитать файл' })
    reader.readAsText(file)
    // Сбрасываем input, чтобы повторный выбор того же файла снова сработал.
    e.target.value = ''
  }

  return (
    <Modal title="Настройки" onClose={onClose} size="lg" labelledById="settings-title">
      {(close) => (
        <>
          <div
            className="tabs"
            role="tablist"
            aria-label="Разделы настроек"
            onKeyDown={onTabKeyDown}
          >
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                id={`settings-tab-${t.key}`}
                aria-selected={tab === t.key}
                aria-controls="settings-panel"
                tabIndex={tab === t.key ? 0 : -1}
                ref={(el) => (tabRefs.current[t.key] = el)}
                className={`tab ${tab === t.key ? 'is-active' : ''}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div
            className="modal__body"
            role="tabpanel"
            id="settings-panel"
            aria-labelledby={`settings-tab-${tab}`}
            tabIndex={0}
          >
            {/* ---------- Внешний вид ---------- */}
            {tab === 'appearance' && (
              <div className="settings-section">
                <p className="settings-hint">Тема оформления интерфейса.</p>
                <div className="radio-group">
                  {[
                    { key: 'system', label: 'Как в системе' },
                    { key: 'light', label: 'Светлая' },
                    { key: 'dark', label: 'Тёмная' },
                  ].map((opt) => (
                    <label key={opt.key} className="radio-tile">
                      <input
                        type="radio"
                        name="theme"
                        checked={form.theme === opt.key}
                        onChange={() => update({ theme: opt.key })}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* ---------- Данные ---------- */}
            {tab === 'data' && (
              <div className="settings-section">
                <p className="settings-hint">
                  Резервная копия сохранит {clients.length}{' '}
                  {clients.length === 1 ? 'клиента' : 'клиентов'} в файл. Токен
                  Telegram в копию не попадает.
                </p>
                <div className="settings-actions">
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={onExportJSON}
                  >
                    <Icon name="download" size={16} /> Скачать JSON
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={onExportCSV}
                  >
                    <Icon name="download" size={16} /> Скачать CSV (Excel)
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Icon name="upload" size={16} /> Загрузить из JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFile}
                    hidden
                  />
                </div>
                <p className="modal__note">
                  Загрузка из файла заменит текущий список клиентов. Сначала
                  сделайте резервную копию.
                </p>
              </div>
            )}

            {/* ---------- Статусы ---------- */}
            {tab === 'statuses' && (
              <div className="settings-section">
                <p className="settings-hint">
                  Свои статусы дел: подпись и цвет. Удалить можно только статус,
                  который никем не используется.
                </p>
                <div className="status-list">
                  {form.statuses.map((s) => {
                    const used = statusCounts[s.key] || 0
                    return (
                      <div key={s.key} className="status-row">
                        <input
                          type="color"
                          className="color-input"
                          value={s.color}
                          onChange={(e) =>
                            editStatus(s.key, { color: e.target.value })
                          }
                          aria-label={`Цвет статуса ${s.label}`}
                        />
                        <input
                          type="text"
                          className="field__input"
                          value={s.label}
                          onChange={(e) =>
                            editStatus(s.key, { label: e.target.value })
                          }
                          aria-label={`Подпись статуса: ${s.label}`}
                        />
                        <span className="status-row__count">
                          {used > 0 ? `${used} кл.` : ''}
                        </span>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => removeStatus(s.key)}
                          disabled={used > 0 || form.statuses.length <= 1}
                          title={
                            used > 0
                              ? 'Используется клиентами'
                              : form.statuses.length <= 1
                                ? 'Нужен хотя бы один статус'
                                : 'Удалить статус'
                          }
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    )
                  })}
                </div>

                <div className="status-row status-row--add">
                  <input
                    type="color"
                    className="color-input"
                    value={newStatus.color}
                    onChange={(e) =>
                      setNewStatus((p) => ({ ...p, color: e.target.value }))
                    }
                    aria-label="Цвет нового статуса"
                  />
                  <input
                    type="text"
                    className="field__input"
                    placeholder="Например: Консультация"
                    value={newStatus.label}
                    onChange={(e) =>
                      setNewStatus((p) => ({ ...p, label: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addStatus()
                      }
                    }}
                    aria-label="Подпись нового статуса"
                  />
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={addStatus}
                    disabled={!newStatus.label.trim()}
                  >
                    <Icon name="plus" size={16} /> Добавить
                  </button>
                </div>
              </div>
            )}

            {/* ---------- Telegram ---------- */}
            {tab === 'telegram' && (
              <div className="settings-section">
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={form.telegramEnabled}
                    onChange={(e) => update({ telegramEnabled: e.target.checked })}
                  />
                  <span>Уведомлять о добавлении нового клиента</span>
                </label>
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={form.reminderEnabled}
                    onChange={(e) => update({ reminderEnabled: e.target.checked })}
                  />
                  <span>
                    Напоминать о событиях на сегодня (при открытии приложения)
                  </span>
                </label>

                <div className="field field--stacked">
                  <label className="field__label" htmlFor="st-token">
                    Токен бота
                  </label>
                  <input
                    id="st-token"
                    className="field__input"
                    type="password"
                    placeholder="123456789:AAExample-token-from-BotFather"
                    value={form.botToken}
                    onChange={(e) => update({ botToken: e.target.value.trim() })}
                    autoComplete="off"
                  />
                </div>

                <div className="field field--stacked">
                  <label className="field__label" htmlFor="st-chat">
                    Chat ID
                  </label>
                  <input
                    id="st-chat"
                    className="field__input"
                    type="text"
                    placeholder="Например: 123456789"
                    value={form.chatId}
                    onChange={(e) => update({ chatId: e.target.value.trim() })}
                    autoComplete="off"
                  />
                </div>

                <details className="hint">
                  <summary>Как получить токен и chat_id?</summary>
                  <ol>
                    <li>
                      Откройте <b>@BotFather</b> в Telegram, команда{' '}
                      <code>/newbot</code> — получите токен.
                    </li>
                    <li>Напишите своему новому боту любое сообщение.</li>
                    <li>
                      Узнайте свой <b>chat_id</b> у бота <b>@userinfobot</b>.
                    </li>
                    <li>Вставьте оба значения сюда и нажмите «Отправить тест».</li>
                  </ol>
                </details>

                <p className="modal__note">
                  Токен хранится в этом браузере (localStorage). Не используйте на
                  общем компьютере. Если токен «засветился» — отзовите его через
                  @BotFather.
                </p>

                {testState.status !== 'idle' && (
                  <p
                    className={`test-result test-result--${testState.status}`}
                    role="status"
                  >
                    {testState.message}
                  </p>
                )}

                <div className="settings-actions">
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={handleTest}
                    disabled={
                      !form.botToken ||
                      !form.chatId ||
                      testState.status === 'loading'
                    }
                  >
                    Отправить тест
                  </button>
                  {(form.botToken || form.chatId) && (
                    <button
                      type="button"
                      className="btn btn--ghost-danger-outline"
                      onClick={handleForget}
                    >
                      Забыть токен
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="modal__footer modal__footer--end">
            <button type="button" className="btn btn--ghost" onClick={close}>
              Отмена
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                onSave(form)
                close()
              }}
            >
              Сохранить
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
